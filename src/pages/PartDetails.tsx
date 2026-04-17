import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ChevronLeft, Share2, Copy, Check, Car, Tag, Clock, User, MessageSquare, Edit3, Trash2, Hash } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Part, VehicleStatus, Vehicle } from '../types';
import { cn } from '../lib/utils';
import { db } from '../lib/firebase';
import { doc, getDoc } from 'firebase/firestore';

export default function PartDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [activePhoto, setActivePhoto] = useState(0);
  const [part, setPart] = useState<Part | null>(null);
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      try {
        const partRef = doc(db, 'parts', id);
        const partSnap = await getDoc(partRef);
        
        if (partSnap.exists()) {
          const partData = { id: partSnap.id, ...partSnap.data() } as Part;
          setPart(partData);
          
          // Get vehicle
          const vehicleRef = doc(db, 'vehicles', partData.vehicleId);
          const vehicleSnap = await getDoc(vehicleRef);
          if (vehicleSnap.exists()) {
            setVehicle({ id: vehicleSnap.id, ...vehicleSnap.data() } as Vehicle);
          }
        }
      } catch (error) {
        console.error("Error fetching part", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  if (loading) return <div className="p-20 text-center font-bold text-gray-400">Carregando...</div>;
  if (!part) return <div className="p-20 text-center font-bold text-gray-400">Peça não encontrada.</div>;

  const statusMap: Record<VehicleStatus, { label: string; color: string }> = {
    available: { label: 'Disponível', color: 'bg-green-500' },
    sold: { label: 'Vendido', color: 'bg-red-500' },
    reserved: { label: 'Reservado', color: 'bg-yellow-500' }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(part.internalCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto pb-12">
      {/* Photo Gallery - Mobile Optimized */}
      <div className="relative aspect-video sm:aspect-[21/9] md:rounded-b-[2rem] overflow-hidden shadow-2xl border-b border-white/10">
        <AnimatePresence mode="wait">
          <motion.img
            key={activePhoto}
            src={part.photos[activePhoto]}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </AnimatePresence>
        
        <div className="absolute top-6 left-6 flex space-x-2">
          <button onClick={() => navigate(-1)} className="p-3 bg-black/40 backdrop-blur-md rounded-xl text-white hover:bg-black/60 transition-all shadow-lg border border-white/20">
            <ChevronLeft className="w-6 h-6" />
          </button>
        </div>

        <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between">
          <div className="flex space-x-2 p-2 bg-black/40 backdrop-blur-md rounded-full border border-white/20">
            {part.photos.map((_, i) => (
              <button 
                key={i} 
                onClick={() => setActivePhoto(i)}
                className={cn(
                  "h-1.5 transition-all rounded-full",
                  activePhoto === i ? "w-8 bg-white" : "w-1.5 bg-white/40"
                )}
              />
            ))}
          </div>
          <button className="p-3 bg-surface rounded-xl text-text-main shadow-xl border border-border-main active:scale-95 transition-transform hover:bg-gray-50">
            <Share2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="px-6 py-10">
        <div className="flex justify-between items-start mb-8">
          <div className="flex-1 pr-4">
            <div className="flex items-center space-x-2 mb-3">
              <span className={cn("px-3 py-0.5 rounded text-[9px] font-black uppercase tracking-widest text-white shadow-sm", part.status === 'available' ? "bg-status-available" : part.status === 'sold' ? "bg-status-sold" : "bg-status-reserved")} >
                {statusMap[part.status].label}
              </span>
              <span className="text-[10px] font-bold text-text-secondary uppercase tracking-widest opacity-60">
                • {part.category}
              </span>
            </div>
            <h1 className="text-3xl font-bold text-text-main leading-none uppercase tracking-tight mb-2">{part.name || 'Sem Nome'}</h1>
            <p className="text-primary font-mono font-bold text-xl tracking-tighter">{part.internalCode}</p>
          </div>
          
          <button 
            onClick={handleCopy}
            className={cn(
              "flex flex-col items-center justify-center p-5 rounded-2xl border transition-all min-w-[120px] shadow-sm",
              copied ? "bg-primary border-primary text-white" : "bg-surface border-border-main text-text-main hover:border-primary hover:text-primary"
            )}
          >
            {copied ? <Check className="w-6 h-6 mb-1.5" /> : <Copy className="w-6 h-6 mb-1.5" />}
            <span className="text-[10px] font-bold uppercase tracking-widest leading-none">{copied ? 'Copiado' : 'Copiar Código'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
          <div className="bg-surface border border-border-main p-5 rounded-xl shadow-sm">
            <div className="flex items-center text-text-secondary text-[10px] font-bold uppercase tracking-widest mb-2 opacity-60">
              <Hash className="w-3.5 h-3.5 mr-2" /> Identificação
            </div>
            <p className="font-mono font-bold text-text-main text-lg">{part.internalCode}</p>
          </div>
          <div className="bg-surface border border-border-main p-5 rounded-xl shadow-sm">
            <div className="flex items-center text-text-secondary text-[10px] font-bold uppercase tracking-widest mb-2 opacity-60">
              <Tag className="w-3.5 h-3.5 mr-2" /> Classificação
            </div>
            <p className="font-bold text-text-main text-lg uppercase tracking-tight">{part.category}</p>
          </div>
        </div>

        <div className="space-y-8 mb-12">
          <div className="bg-surface border border-border-main rounded-xl p-6 shadow-sm">
            <div className="flex items-center text-text-secondary text-[10px] font-bold uppercase tracking-widest mb-3 opacity-60">
              <MessageSquare className="w-4 h-4 mr-2" /> Notas do Técnico
            </div>
            <p className="text-text-main leading-relaxed font-medium italic text-sm">
              {part.notes || 'Nenhuma observação técnica cadastrada para esta peça.'}
            </p>
          </div>

          <div className="flex items-center justify-between p-6 bg-primary/5 rounded-xl border border-primary/10 transition-all hover:bg-primary/10">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary/20">
                <Car className="w-7 h-7" />
              </div>
              <div>
                <p className="text-[9px] font-black uppercase tracking-widest text-primary mb-1">Veículo de Origem</p>
                <p className="font-bold text-text-main text-lg leading-tight">{vehicle ? `${vehicle.brand} ${vehicle.model}` : 'Buscando...'}</p>
                <p className="text-xs font-bold font-mono text-text-secondary uppercase">{vehicle?.internalCode}</p>
              </div>
            </div>
            {vehicle && (
              <Link to={`/vehicle/${vehicle.id}`} className="p-3 bg-surface rounded-lg border border-border-main text-primary hover:bg-primary hover:text-white transition-all shadow-sm">
                <ChevronLeft className="w-5 h-5 rotate-180" />
              </Link>
            )}
          </div>
        </div>

        <div className="border-t border-border-main pt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center border border-border-main">
              <User className="w-6 h-6 text-text-secondary" />
            </div>
            <div>
              <p className="text-[10px] text-text-secondary font-bold uppercase tracking-widest opacity-60 mb-1">Responsável pelo Cadastro</p>
              <p className="text-sm font-bold text-text-main uppercase">{part.createdBy || 'Sistema'}</p>
            </div>
          </div>
          <div className="flex items-center text-text-secondary bg-gray-50 px-4 py-2 rounded-lg border border-border-main">
            <Clock className="w-4 h-4 mr-2 opacity-60" />
            <span className="text-[10px] font-bold uppercase tracking-widest">
              {part.createdAt ? new Date(part.createdAt).toLocaleDateString('pt-BR') : 'Data não disponível'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-16">
          <button className="py-5 bg-text-main text-white rounded-xl font-bold flex items-center justify-center space-x-2 active:scale-95 transition-all shadow-xl shadow-text-main/10 uppercase text-xs tracking-widest hover:bg-primary">
            <Edit3 className="w-4 h-4" />
            <span>Editar Registro</span>
          </button>
          <button className="py-5 bg-status-sold/10 text-status-sold rounded-xl font-bold flex items-center justify-center space-x-2 hover:bg-status-sold hover:text-white transition-all uppercase text-xs tracking-widest border border-status-sold/20">
            <Trash2 className="w-4 h-4" />
            <span>Remover do Estoque</span>
          </button>
        </div>
      </div>
    </div>
  );
}
