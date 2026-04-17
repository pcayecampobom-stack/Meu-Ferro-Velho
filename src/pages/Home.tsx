import { useState, useEffect } from 'react';
import { Plus, Search, Car, Filter, ChevronRight, Hash, Calendar, Palette, FileDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Vehicle } from '../types';
import { cn } from '../lib/utils';
import { Link } from 'react-router-dom';
import { db, auth } from '../lib/firebase';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { exportToExcel } from '../lib/excelUtils';

export default function Home() {
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [filters, setFilters] = useState({ brand: '', year: '', color: '' });
  
  // Form State
  const [newVehicle, setNewVehicle] = useState({
    brand: '',
    model: '',
    year: new Date().getFullYear(),
    color: '',
    plate: '',
    internalCode: ''
  });

  useEffect(() => {
    const q = query(collection(db, 'vehicles'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const vehicleList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Vehicle[];
      setVehicles(vehicleList);
    });
    return () => unsubscribe();
  }, []);

  const handleAddVehicle = async () => {
    if (!newVehicle.brand || !newVehicle.model || !newVehicle.internalCode) {
      alert('Preencha os campos obrigatórios!');
      return;
    }
    
    try {
      await addDoc(collection(db, 'vehicles'), {
        ...newVehicle,
        createdAt: serverTimestamp(),
        createdBy: auth.currentUser?.uid
      });
      setIsAddOpen(false);
      setNewVehicle({ brand: '', model: '', year: new Date().getFullYear(), color: '', plate: '', internalCode: '' });
    } catch (error) {
      alert('Erro ao cadastrar veículo. Verifique as permissões.');
    }
  };

  const handleExport = () => {
    const exportData = filteredVehicles.map(v => ({
      Marca: v.brand,
      Modelo: v.model,
      Ano: v.year,
      Cor: v.color,
      Placa: v.plate || 'N/A',
      'Código Interno': v.internalCode
    }));
    exportToExcel(exportData, 'lista-veiculos');
  };

  const brands = Array.from(new Set(vehicles.map(v => v.brand))).sort();
  const years = Array.from(new Set(vehicles.map(v => v.year))).sort((a, b) => (b as number) - (a as number));
  const colors = Array.from(new Set(vehicles.map(v => v.color))).sort();

  const filteredVehicles = vehicles.filter(v => {
    const matchesSearch = v.brand.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.model.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.internalCode.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesBrand = !filters.brand || v.brand === filters.brand;
    const matchesYear = !filters.year || v.year === Number(filters.year);
    const matchesColor = !filters.color || v.color === filters.color;

    return matchesSearch && matchesBrand && matchesYear && matchesColor;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <header className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-text-main tracking-tight uppercase">Veículos Desmontados</h1>
          <p className="text-text-secondary font-medium mt-1">Gerencie a entrada de novos veículos para estoque.</p>
        </div>
        <button 
          onClick={handleExport}
          className="flex items-center justify-center space-x-2 px-6 py-3 bg-surface border border-border-main text-text-secondary rounded-xl hover:bg-gray-50 transition-colors font-bold uppercase text-[10px] tracking-widest shadow-sm"
        >
          <FileDown className="w-4 h-4 text-primary" />
          <span>Exportar Excel</span>
        </button>
      </header>

      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary group-focus-within:text-primary transition-colors w-5 h-5" />
          <input
            type="text"
            placeholder="Buscar por código, marca ou modelo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-4 bg-surface border border-border-main rounded-xl focus:border-primary outline-none transition-all shadow-sm focus:shadow-md"
          />
        </div>
        <button 
          onClick={() => setIsFilterOpen(true)}
          className={cn(
            "flex items-center justify-center space-x-2 px-6 py-4 bg-surface border border-border-main text-text-secondary rounded-xl hover:bg-gray-50 transition-colors font-bold",
            Object.values(filters).some(Boolean) && "border-primary text-primary bg-primary/5"
          )}
        >
          <Filter className="w-5 h-5" />
          <span className="uppercase text-xs tracking-widest">Filtros</span>
          {Object.values(filters).some(Boolean) && (
            <span className="w-2 h-2 bg-primary rounded-full ml-1" />
          )}
        </button>
      </div>

      {/* Active Filters Display */}
      {Object.values(filters).some(Boolean) && (
        <div className="flex flex-wrap gap-2 mb-8">
           {filters.brand && (
             <span className="px-3 py-1 bg-gray-100 text-text-secondary rounded-full text-[10px] font-bold uppercase tracking-widest flex items-center">
               Marca: {filters.brand}
               <button onClick={() => setFilters(f => ({ ...f, brand: '' }))} className="ml-2 hover:text-red-500">×</button>
             </span>
           )}
           {filters.year && (
             <span className="px-3 py-1 bg-gray-100 text-text-secondary rounded-full text-[10px] font-bold uppercase tracking-widest flex items-center">
               Ano: {filters.year}
               <button onClick={() => setFilters(f => ({ ...f, year: '' }))} className="ml-2 hover:text-red-500">×</button>
             </span>
           )}
           {filters.color && (
             <span className="px-3 py-1 bg-gray-100 text-text-secondary rounded-full text-[10px] font-bold uppercase tracking-widest flex items-center">
               Cor: {filters.color}
               <button onClick={() => setFilters(f => ({ ...f, color: '' }))} className="ml-2 hover:text-red-500">×</button>
             </span>
           )}
           <button 
            onClick={() => setFilters({ brand: '', year: '', color: '' })}
            className="text-[10px] font-bold text-primary uppercase tracking-widest hover:underline"
           >
             Limpar Tudo
           </button>
        </div>
      )}

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        <AnimatePresence mode="popLayout">
          {filteredVehicles.map((vehicle) => (
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              key={vehicle.id}
            >
              <Link
                to={`/vehicle/${vehicle.id}`}
                className="group bg-surface rounded-xl border border-border-main p-6 flex flex-col h-full hover:shadow-xl hover:border-primary transition-all active:scale-[0.98]"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center group-hover:bg-primary transition-colors shadow-sm">
                    <Car className="text-primary w-6 h-6 group-hover:text-white transition-colors" />
                  </div>
                  <div className="bg-bg-app border border-border-main px-3 py-1 rounded text-[10px] font-bold text-text-secondary uppercase tracking-widest group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                    ID: {vehicle.internalCode}
                  </div>
                </div>

                <h3 className="text-xl font-bold text-text-main group-hover:text-primary transition-colors leading-tight">
                  {vehicle.brand} {vehicle.model}
                </h3>
                
                <div className="mt-4 flex flex-col space-y-2">
                  <div className="flex items-center text-text-secondary text-sm font-medium">
                    <Calendar className="w-4 h-4 mr-2" />
                    <span>Ano: {vehicle.year}</span>
                  </div>
                  <div className="flex items-center text-text-secondary text-sm font-medium">
                    <Palette className="w-4 h-4 mr-2" />
                    <span>Cor: {vehicle.color}</span>
                  </div>
                  {vehicle.plate && (
                    <div className="flex items-center text-text-secondary text-sm font-medium">
                      <Hash className="w-4 h-4 mr-2" />
                      <span className="font-mono">Placa: {vehicle.plate}</span>
                    </div>
                  )}
                </div>

                <div className="mt-auto pt-6 flex items-center justify-between text-primary font-bold text-xs uppercase tracking-widest">
                  <span>Ver peças</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* FAB */}
      <button
        onClick={() => setIsAddOpen(true)}
        className="fixed right-8 bottom-8 md:bottom-12 w-14 h-14 bg-primary text-white rounded-full shadow-2xl shadow-primary/30 flex items-center justify-center hover:bg-primary-dark hover:scale-110 active:scale-95 transition-all z-40"
      >
        <Plus className="w-8 h-8" />
      </button>

      {/* Add Modal Placeholder */}
      <AnimatePresence>
        {isAddOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAddOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-surface border border-border-main w-full max-w-lg rounded-2xl p-8 shadow-2xl"
            >
              <h2 className="text-2xl font-bold text-text-main mb-2 uppercase tracking-tight">Novo Veículo</h2>
              <p className="text-text-secondary text-sm mb-6 font-medium">Preencha os dados do veículo recebido para estoque.</p>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-1.5 block">Marca</label>
                    <input 
                      type="text" 
                      value={newVehicle.brand}
                      onChange={(e) => setNewVehicle({...newVehicle, brand: e.target.value})}
                      className="w-full px-4 py-3 bg-gray-50 border border-border-main focus:border-primary outline-none rounded-lg transition-all font-medium text-sm" 
                      placeholder="Ex: Toyota" 
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-1.5 block">Modelo</label>
                    <input 
                      type="text" 
                      value={newVehicle.model}
                      onChange={(e) => setNewVehicle({...newVehicle, model: e.target.value})}
                      className="w-full px-4 py-3 bg-gray-50 border border-border-main focus:border-primary outline-none rounded-lg transition-all font-medium text-sm" 
                      placeholder="Ex: Corolla" 
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-1.5 block">Ano</label>
                    <input 
                      type="number" 
                      value={newVehicle.year}
                      onChange={(e) => setNewVehicle({...newVehicle, year: parseInt(e.target.value)})}
                      className="w-full px-4 py-3 bg-gray-50 border border-border-main focus:border-primary outline-none rounded-lg transition-all font-medium text-sm" 
                      placeholder="2024" 
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-1.5 block">Cor</label>
                    <input 
                      type="text" 
                      value={newVehicle.color}
                      onChange={(e) => setNewVehicle({...newVehicle, color: e.target.value})}
                      className="w-full px-4 py-3 bg-gray-50 border border-border-main focus:border-primary outline-none rounded-lg transition-all font-medium text-sm" 
                      placeholder="Prata" 
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-1.5 block">Código Interno (Obrigatório)</label>
                  <input 
                    type="text" 
                    value={newVehicle.internalCode}
                    onChange={(e) => setNewVehicle({...newVehicle, internalCode: e.target.value})}
                    className="w-full px-4 py-3 bg-gray-50 border border-border-main focus:border-primary outline-none rounded-lg transition-all font-mono font-bold text-sm" 
                    placeholder="V00X" 
                  />
                </div>
                <button 
                  onClick={handleAddVehicle}
                  className="w-full bg-primary text-white font-bold py-4 rounded-xl shadow-lg shadow-primary/20 mt-4 active:scale-95 transition-transform uppercase text-xs tracking-widest hover:bg-primary-dark"
                >
                  Cadastrar Veículo
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Filter Modal */}
      <AnimatePresence>
        {isFilterOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsFilterOpen(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-surface border border-border-main w-full max-w-md rounded-2xl p-8 shadow-2xl"
            >
              <h2 className="text-2xl font-bold text-text-main mb-6 uppercase tracking-tight">Filtrar Estoque</h2>
              
              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-2 block">Por Marca</label>
                  <select 
                    value={filters.brand}
                    onChange={(e) => setFilters(f => ({ ...f, brand: e.target.value }))}
                    className="w-full px-4 py-3 bg-gray-50 border border-border-main rounded-xl outline-none focus:border-primary font-medium text-sm transition-all appearance-none"
                  >
                    <option value="">Todas as Marcas</option>
                    {brands.map(b => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-2 block">Por Ano</label>
                  <select 
                    value={filters.year}
                    onChange={(e) => setFilters(f => ({ ...f, year: e.target.value }))}
                    className="w-full px-4 py-3 bg-gray-50 border border-border-main rounded-xl outline-none focus:border-primary font-medium text-sm transition-all appearance-none"
                  >
                    <option value="">Todos os Anos</option>
                    {years.map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-2 block">Por Cor</label>
                  <select 
                    value={filters.color}
                    onChange={(e) => setFilters(f => ({ ...f, color: e.target.value }))}
                    className="w-full px-4 py-3 bg-gray-50 border border-border-main rounded-xl outline-none focus:border-primary font-medium text-sm transition-all appearance-none"
                  >
                    <option value="">Todas as Cores</option>
                    {colors.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <button 
                  onClick={() => setIsFilterOpen(false)}
                  className="w-full bg-primary text-white font-bold py-4 rounded-xl shadow-lg uppercase text-xs tracking-widest hover:bg-primary-dark transition-all mt-4"
                >
                  Aplicar Filtros
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
