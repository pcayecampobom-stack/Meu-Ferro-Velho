import { useState, useEffect } from 'react';
import { Search, Car, Package, ChevronRight, Hash, Filter, ArrowUpRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from 'react-router-dom';
import { cn } from '../lib/utils';
import { db } from '../lib/firebase';
import { collection, query, getDocs, where } from 'firebase/firestore';

export default function GlobalSearch() {
  const [queryTerm, setQueryTerm] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (queryTerm.length < 2) {
      setResults([]);
      return;
    }

    const searchStock = async () => {
      setIsSearching(true);
      try {
        const vQuery = query(collection(db, 'vehicles'));
        const pQuery = query(collection(db, 'parts'));
        
        const [vSnap, pSnap] = await Promise.all([getDocs(vQuery), getDocs(pQuery)]);
        
        const vResults = vSnap.docs
          .map(doc => ({ id: doc.id, type: 'vehicle', ...doc.data() as any }))
          .filter(v => 
            v.brand.toLowerCase().includes(queryTerm.toLowerCase()) || 
            v.model.toLowerCase().includes(queryTerm.toLowerCase()) ||
            v.internalCode.toLowerCase().includes(queryTerm.toLowerCase())
          );
        
        const pResults = pSnap.docs
          .map(doc => ({ id: doc.id, type: 'part', ...doc.data() as any }))
          .filter(p => 
            p.internalCode.toLowerCase().includes(queryTerm.toLowerCase()) ||
            p.category.toLowerCase().includes(queryTerm.toLowerCase()) ||
            (p.name && p.name.toLowerCase().includes(queryTerm.toLowerCase()))
          );

        setResults([...vResults, ...pResults]);
      } catch (error) {
        console.error("Search error", error);
      } finally {
        setIsSearching(false);
      }
    };

    const timer = setTimeout(searchStock, 300);
    return () => clearTimeout(timer);
  }, [queryTerm]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="relative mb-12">
        <div className="absolute inset-y-0 left-6 flex items-center pointer-events-none">
          <Search className={cn("h-6 w-6 transition-colors", isSearching ? "text-primary animate-pulse" : "text-text-secondary opacity-40")} />
        </div>
        <input
          autoFocus
          type="text"
          value={queryTerm}
          onChange={(e) => setQueryTerm(e.target.value)}
          placeholder="Pesquisar Veículos ou Peças..."
          className="block w-full pl-16 pr-6 py-7 bg-surface border border-border-main rounded-2xl text-xl font-bold placeholder-text-secondary focus:border-primary outline-none shadow-2xl shadow-gray-100 transition-all uppercase tracking-tight"
        />
        {isSearching && (
          <div className="absolute right-6 top-1/2 -translate-y-1/2">
            <div className="w-5 h-5 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
          </div>
        )}
      </div>

      <div className="space-y-3">
        <AnimatePresence mode='popLayout'>
          {queryTerm.length >= 2 ? (
            results.map((result) => (
              <motion.div
                layout
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                key={`${result.type}-${result.id}`}
              >
                <Link
                  to={result.type === 'vehicle' ? `/vehicle/${result.id}` : `/part/${result.id}`}
                  className="bg-surface p-4 rounded-xl border border-border-main flex items-center group hover:border-primary hover:shadow-xl transition-all active:scale-[0.99]"
                >
                  <div className={cn(
                    "w-16 h-16 rounded-lg flex items-center justify-center shrink-0 overflow-hidden border border-border-main",
                    result.type === 'vehicle' ? "bg-primary/5 text-primary" : "bg-gray-50"
                  )}>
                    {result.type === 'vehicle' ? (
                      <Car className="w-8 h-8" />
                    ) : (
                      <img src={result.photos?.[0]} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    )}
                  </div>

                  <div className="ml-5 flex-1 min-w-0">
                    <p className="text-[9px] font-black uppercase tracking-[0.2em] text-primary mb-1 opacity-80">
                      {result.type === 'vehicle' ? 'Veículo' : 'Componente'}
                    </p>
                    <h3 className="font-bold text-text-main group-hover:text-primary transition-colors truncate uppercase tracking-tight leading-tight">
                      {result.type === 'vehicle' ? `${result.brand} ${result.model}` : result.name || 'Sem Identificação'}
                    </h3>
                    <p className="text-[11px] text-text-secondary font-bold font-mono truncate uppercase tracking-tighter opacity-60">
                      {result.internalCode} {result.type === 'vehicle' ? `• ${result.color}` : ''}
                    </p>
                  </div>

                  <div className="ml-4 p-3 bg-gray-50 rounded-lg group-hover:bg-primary group-hover:text-white transition-colors border border-border-main group-hover:border-primary">
                    <ArrowUpRight className="w-5 h-5" />
                  </div>
                </Link>
              </motion.div>
            ))
          ) : (
            <div className="py-24 text-center">
              <div className="w-24 h-24 bg-gray-50 border border-dashed border-border-main rounded-full flex items-center justify-center mx-auto mb-6">
                <Search className="w-10 h-10 text-text-secondary opacity-20" />
              </div>
              <p className="text-text-secondary font-bold uppercase tracking-[0.3em] text-[10px] opacity-40">Aguardando termo de pesquisa...</p>
            </div>
          )}
          
          {queryTerm.length >= 2 && results.length === 0 && !isSearching && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-24 text-center">
               <div className="w-24 h-24 bg-gray-50 border border-dashed border-border-main rounded-full flex items-center justify-center mx-auto mb-6">
                <Filter className="w-10 h-10 text-status-sold opacity-20" />
              </div>
              <p className="text-text-secondary font-bold uppercase tracking-widest text-xs">Nenhum registro para "{queryTerm}"</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {queryTerm.length > 1 && results.length > 0 && (
        <div className="mt-8 text-center text-[10px] font-bold text-gray-300 uppercase tracking-[0.25em]">
          Fim dos resultados
        </div>
      )}
    </div>
  );
}
