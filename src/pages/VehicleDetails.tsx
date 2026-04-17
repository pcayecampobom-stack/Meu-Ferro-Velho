import { useState, useRef, useEffect, ChangeEvent } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Plus, ChevronLeft, Package, Search, Filter, Camera, Copy, Check, Upload, X, FileDown, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Part, Vehicle, VehicleStatus, CATEGORIES, PartCategory } from '../types';
import { cn } from '../lib/utils';
import { db, auth } from '../lib/firebase';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, doc, getDoc, orderBy, deleteDoc } from 'firebase/firestore';
import { exportToExcel } from '../lib/excelUtils';

export default function VehicleDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newPartPhotos, setNewPartPhotos] = useState<string[]>([]);
  
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [parts, setParts] = useState<Part[]>([]);
  const [newPart, setNewPart] = useState({
    name: '',
    internalCode: '',
    category: 'Outros' as PartCategory,
    notes: ''
  });
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!id) return;

    // Get Vehicle
    const vehicleRef = doc(db, 'vehicles', id);
    getDoc(vehicleRef).then(snap => {
      if (snap.exists()) setVehicle({ id: snap.id, ...snap.data() } as Vehicle);
    });

    // Listen to Parts
    const q = query(collection(db, 'parts'), where('vehicleId', '==', id), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const partsList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Part[];
      setParts(partsList);
    });

    return () => unsubscribe();
  }, [id]);

  const handleAddPart = async () => {
    if (!newPart.internalCode || newPartPhotos.length === 0) {
      alert('Preencha o código e adicione pelo menos uma foto!');
      return;
    }
    
    try {
      await addDoc(collection(db, 'parts'), {
        ...newPart,
        vehicleId: id!,
        photos: newPartPhotos,
        status: 'available',
        createdAt: serverTimestamp(),
        createdBy: auth.currentUser?.uid
      });
      setIsAddOpen(false);
      setNewPart({ name: '', internalCode: '', category: 'Outros', notes: '' });
      setNewPartPhotos([]);
    } catch (error) {
      alert('Erro ao cadastrar peça.');
    }
  };

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
  };

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const newUrls = Array.from(files).map(file => URL.createObjectURL(file as unknown as Blob));
      setNewPartPhotos(prev => [...prev, ...newUrls]);
    }
  };

  const handleDeleteVehicle = async () => {
    if (!id || !vehicle) return;
    if (!confirm(`Tem certeza que deseja excluir o veículo ${vehicle.brand} ${vehicle.model}? Esta ação é irreversível.`)) return;

    try {
      await deleteDoc(doc(db, 'vehicles', id));
      navigate('/');
    } catch (error) {
      alert('Erro ao excluir veículo.');
    }
  };

  const handleDeletePart = async (partId: string) => {
    if (!confirm('Tem certeza que deseja excluir esta peça?')) return;

    try {
      await deleteDoc(doc(db, 'parts', partId));
    } catch (error) {
      alert('Erro ao excluir peça.');
    }
  };

  const handleExport = () => {
    if (!vehicle) return;
    const exportData = parts.map(p => ({
      Peça: p.name || 'Sem Nome',
      'Código Interno': p.internalCode,
      Categoria: p.category,
      Status: p.status === 'available' ? 'Disponível' : p.status === 'sold' ? 'Vendido' : 'Reservado',
      Observações: p.notes || '',
      Veículo: `${vehicle.brand} ${vehicle.model}`
    }));
    exportToExcel(exportData, `pecas-${vehicle.internalCode}`);
  };

  const statusColors: Record<VehicleStatus, string> = {
    available: 'bg-green-100 text-green-700',
    sold: 'bg-red-100 text-red-700',
    reserved: 'bg-yellow-100 text-yellow-700'
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8 flex items-center justify-between">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-surface border border-border-main rounded-xl transition-colors text-text-secondary">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <button 
              onClick={handleExport}
              className="hidden sm:flex items-center justify-center space-x-2 px-4 py-2 bg-surface border border-border-main text-text-secondary rounded-lg hover:bg-gray-50 transition-colors font-bold uppercase text-[10px] tracking-widest shadow-sm"
            >
              <FileDown className="w-4 h-4 text-primary" />
              <span>Exportar</span>
            </button>
            <button 
              onClick={handleDeleteVehicle}
              className="flex items-center justify-center p-2 bg-red-50 border border-red-200 text-red-600 rounded-lg hover:bg-red-100 transition-colors shadow-sm"
              title="Excluir Veículo"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
          <div className="text-right">
            <h2 className="text-2xl font-bold text-text-main tracking-tight uppercase leading-none mb-1">{vehicle ? `${vehicle.brand} ${vehicle.model}` : 'Veículo'}</h2>
            <p className="text-text-secondary text-xs font-bold uppercase tracking-widest">{vehicle ? `${vehicle.internalCode} • ${vehicle.color}` : 'Carregando...'}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4 mb-10">
        <div className="relative flex-1 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary group-focus-within:text-primary transition-colors w-5 h-5" />
          <input
            type="text"
            placeholder="Buscar peça neste veículo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-4 bg-surface border border-border-main rounded-xl focus:border-primary outline-none transition-all shadow-sm"
          />
        </div>
        <button className="flex items-center justify-center space-x-2 px-6 py-4 bg-surface border border-border-main text-text-secondary rounded-xl hover:bg-gray-50 transition-colors font-bold uppercase text-xs tracking-widest">
          <Filter className="w-5 h-5" />
          <span>Filtros</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {parts.filter(p => p.internalCode.toLowerCase().includes(searchTerm.toLowerCase()) || (p.name && p.name.toLowerCase().includes(searchTerm.toLowerCase()))).map((part) => (
          <motion.div
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            key={part.id}
            className="group bg-surface rounded-xl border border-border-main overflow-hidden hover:border-primary transition-all flex flex-col hover:shadow-xl"
          >
            <div className="relative aspect-video bg-gray-100">
              <img 
                src={part.photos[0]} 
                alt={part.name || 'Peça'} 
                className="w-full h-full object-cover transition-transform group-hover:scale-105" 
                referrerPolicy="no-referrer"
              />
              <div className={cn(
                "absolute top-3 right-3 px-3 py-1 rounded text-[10px] font-bold uppercase tracking-widest text-white shadow-lg",
                part.status === 'available' ? "bg-status-available" : part.status === 'sold' ? "bg-status-sold" : "bg-status-reserved"
              )}>
                {part.status === 'available' ? 'Disponível' : part.status === 'sold' ? 'Vendido' : 'Reservado'}
              </div>
            </div>
            
            <div className="p-5 flex-1 flex flex-col">
              <div className="flex justify-between items-start mb-2 text-text-secondary">
                <span className="text-[10px] font-bold uppercase tracking-widest">{part.category}</span>
                <div className="flex items-center space-x-1">
                  <button 
                    onClick={() => handleCopy(part.internalCode)}
                    className="p-1 hover:bg-primary/10 hover:text-primary rounded transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button 
                    onClick={() => handleDeletePart(part.id)}
                    className="p-1 hover:bg-red-100 hover:text-red-600 rounded transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <h3 className="font-bold text-text-main mb-1 group-hover:text-primary transition-colors truncate uppercase text-sm tracking-tight leading-tight">
                {part.name || 'Sem Nome'}
              </h3>
              <p className="text-[11px] font-bold font-mono text-primary mb-4 uppercase tracking-tighter">{part.internalCode}</p>
              
              <Link
                to={`/part/${part.id}`}
                className="mt-auto w-full py-3 bg-gray-50 text-text-secondary font-bold rounded-lg border border-border-main hover:bg-primary hover:text-white transition-all text-center text-xs uppercase tracking-widest"
              >
                Detalhes
              </Link>
            </div>
          </motion.div>
        ))}
      </div>

      <button
        onClick={() => setIsAddOpen(true)}
        className="fixed right-8 bottom-8 w-14 h-14 bg-primary text-white rounded-full shadow-2xl flex items-center justify-center hover:bg-primary-dark hover:scale-110 active:scale-95 transition-all z-40"
      >
        <Plus className="w-8 h-8" />
      </button>

      {/* Add Part Modal */}
      <AnimatePresence>
        {isAddOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsAddOpen(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <motion.div initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }} className="relative bg-surface border border-border-main w-full max-w-2xl rounded-2xl p-8 shadow-2xl overflow-y-auto max-h-[90vh]">
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-2xl font-bold text-text-main uppercase tracking-tight">Novo Cadastro de Peça</h2>
                <button onClick={() => setIsAddOpen(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors text-text-secondary"><X className="w-6 h-6"/></button>
              </div>

              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-1.5 block">Nome da Peça (Opcional)</label>
                  <input 
                    type="text" 
                    value={newPart.name}
                    onChange={(e) => setNewPart({...newPart, name: e.target.value})}
                    className="w-full px-4 py-4 bg-gray-50 border border-border-main rounded-xl focus:border-primary outline-none font-medium text-sm transition-all" 
                    placeholder="Ex: Porta Dianteira Esquerda" 
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-1.5 block font-bold">Cód. Interno (OBRIGATÓRIO)</label>
                  <input 
                    type="text" 
                    value={newPart.internalCode}
                    onChange={(e) => setNewPart({...newPart, internalCode: e.target.value})}
                    className="w-full px-4 py-4 bg-gray-50 border border-border-main rounded-xl focus:border-primary outline-none transition-all font-mono font-bold text-sm" 
                    placeholder="Ex: PT-1234-A" 
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-2 block">Categoria</label>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map(cat => (
                      <button 
                        key={cat} 
                        onClick={() => setNewPart({...newPart, category: cat})}
                        className={cn(
                          "px-4 py-2 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all",
                          newPart.category === cat 
                            ? "bg-primary text-white shadow-md shadow-primary/20" 
                            : "bg-gray-100 text-text-secondary hover:bg-primary/10 hover:text-primary"
                        )}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-2 block">Fotos (OBRIGATÓRIO - MÚLTIPLAS)</label>
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mt-2">
                    {newPartPhotos.map((url, i) => (
                      <div key={i} className="relative aspect-square rounded-xl overflow-hidden border border-border-main group">
                        <img src={url} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <button 
                          onClick={() => setNewPartPhotos(prev => prev.filter((_, idx) => idx !== i))}
                          className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="w-3 h-3"/>
                        </button>
                      </div>
                    ))}
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="aspect-square bg-primary/5 border-2 border-dashed border-primary/20 rounded-xl flex flex-col items-center justify-center text-primary hover:bg-primary/10 transition-all group"
                    >
                      <Camera className="w-8 h-8 mb-2 group-hover:scale-110 transition-transform" />
                      <span className="text-[10px] font-bold uppercase tracking-widest">Adicionar</span>
                    </button>
                  </div>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    multiple 
                    accept="image/*" 
                    className="hidden" 
                    onChange={handlePhotoUpload}
                  />
                </div>

                <div className="pt-4 flex gap-4">
                   <button 
                    onClick={() => setIsAddOpen(false)}
                    className="flex-1 py-4 border border-border-main text-text-secondary font-bold rounded-xl hover:bg-gray-50 transition-all uppercase text-xs tracking-widest"
                  >
                    Cancelar
                  </button>
                  <button 
                    onClick={handleAddPart}
                    className="flex-[2] bg-primary text-white font-bold py-4 rounded-xl shadow-xl shadow-primary/20 active:scale-95 transition-all uppercase text-xs tracking-widest hover:bg-primary-dark"
                  >
                    Salvar Peça no Estoque
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
