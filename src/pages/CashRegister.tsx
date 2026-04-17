import { useState, useEffect } from 'react';
import { Wallet, Plus, Trash2, ShieldCheck, Search, Filter, Calendar as CalendarIcon, ArrowLeftRight, CreditCard, Banknote, Clock, FileDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, Sale, ADMIN_ACCESS_CODE, PAYMENT_METHODS } from '../types';
import { cn } from '../lib/utils';
import { db, auth } from '../lib/firebase';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, orderBy, deleteDoc, doc } from 'firebase/firestore';
import { exportToExcel } from '../lib/excelUtils';

export default function CashRegister({ user }: { user: UserProfile }) {
  const [isAdminView, setIsAdminView] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [adminCode, setAdminCode] = useState('');
  const [isAddSaleOpen, setIsAddSaleOpen] = useState(false);
  const [sales, setSales] = useState<Sale[]>([]);
  
  const [newSale, setNewSale] = useState({
    partCode: '',
    value: 0,
    paymentMethod: 'pix' as any
  });

  useEffect(() => {
    let q;
    if (isAdminView) {
      q = query(collection(db, 'sales'), orderBy('date', 'desc'));
    } else {
      q = query(collection(db, 'sales'), where('userId', '==', user.uid), orderBy('date', 'desc'));
    }

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const salesList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        date: doc.data().date?.toMillis() || Date.now()
      })) as Sale[];
      setSales(salesList);
    });

    return () => unsubscribe();
  }, [isAdminView, user.uid]);

  const handleAddSale = async () => {
    if (!newSale.partCode || newSale.value <= 0) {
      alert('Preencha os dados da venda corretamente!');
      return;
    }

    try {
      await addDoc(collection(db, 'sales'), {
        partId: 'manual', // or lookup part if needed
        partCode: newSale.partCode,
        userId: user.uid,
        employeeName: user.displayName,
        value: Number(newSale.value),
        paymentMethod: newSale.paymentMethod,
        date: serverTimestamp()
      });
      setIsAddSaleOpen(false);
      setNewSale({ partCode: '', value: 0, paymentMethod: 'pix' });
    } catch (error) {
      alert('Erro ao registrar venda.');
    }
  };

  const totalToday = sales.reduce((acc, sale) => acc + sale.value, 0);

  const handleExport = () => {
    const exportData = sales.map(s => ({
      Data: s.date ? new Date(s.date.seconds * 1000).toLocaleString('pt-BR') : 'N/A',
      'Código Peça': s.partCode,
      Valor: s.value,
      'Método Pagamento': s.paymentMethod.toUpperCase(),
      Colaborador: s.employeeName
    }));
    exportToExcel(exportData, isAdminView ? 'vendas-geral' : `vendas-${user.displayName}`);
  };

  const handleAdminVerify = () => {
    if (adminCode === ADMIN_ACCESS_CODE) {
      setIsAdminView(true);
      setShowAdminLogin(false);
    } else {
      alert('Código administrativo incorreto!');
    }
  };

  const handleDeleteSale = async (saleId: string) => {
    if (!confirm('Deseja realmente excluir este registro de pagamento?')) return;

    try {
      await deleteDoc(doc(db, 'sales', saleId));
    } catch (error) {
      alert('Erro ao excluir registro.');
    }
  };

  const getMethodIcon = (method: string) => {
    switch(method) {
      case 'pix': return <div className="w-8 h-8 bg-teal-50 text-teal-600 rounded-lg flex items-center justify-center font-bold text-xs uppercase">Pix</div>;
      case 'cartão': return <CreditCard className="w-5 h-5 text-blue-500" />;
      case 'dinheiro': return <Banknote className="w-5 h-5 text-green-500" />;
      default: return null;
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-text-main tracking-tight uppercase leading-none mb-1">Livro de Caixa</h1>
          <p className="text-text-secondary text-xs font-medium">Controle financeiro de vendas diárias e comissões.</p>
        </div>
        {!isAdminView && (
          <button 
            onClick={() => setShowAdminLogin(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-surface hover:bg-gray-50 text-text-secondary border border-border-main rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all shadow-sm"
          >
            <ShieldCheck className="w-4 h-4 text-primary" />
            <span>Acesso Admin</span>
          </button>
        )}
        {isAdminView && (
          <div className="bg-primary/10 text-primary border border-primary/20 px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest flex items-center shadow-sm">
            <ShieldCheck className="w-4 h-4 mr-2" />
            Gestão Total (Admin)
          </div>
        )}
      </header>

      {/* Summary Card */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-primary rounded-2xl p-8 text-white shadow-2xl shadow-primary/20 mb-10 relative overflow-hidden"
      >
        <div className="relative z-10">
          <p className="text-white/60 uppercase text-[10px] font-bold tracking-widest mb-3">Saldo em Aberto (Hoje)</p>
          <div className="flex items-baseline space-x-2 mb-6">
            <span className="text-2xl font-medium opacity-60">R$</span>
            <h2 className="text-5xl font-black tracking-tighter"> {totalToday.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h2>
          </div>
          <div className="flex items-center text-[10px] font-bold bg-white/10 border border-white/20 w-fit px-4 py-2 rounded-lg uppercase tracking-widest backdrop-blur-md">
            <ArrowLeftRight className="w-3.5 h-3.5 mr-2 opacity-60" />
            {sales.length} operacões sincronizadas
          </div>
        </div>
        <Wallet className="absolute -bottom-10 -right-10 w-48 h-48 text-white/10" />
      </motion.div>

      {/* Sales List */}
      <div className="flex items-center justify-between mb-6 px-1">
        <h3 className="text-sm font-bold text-text-main uppercase tracking-widest flex items-center">
            <Clock className="w-4 h-4 mr-2 text-primary" /> Histórico Operacional
        </h3>
        <div className="flex items-center space-x-3">
          <button 
            onClick={handleExport}
            className="flex items-center space-x-2 px-3 py-1.5 bg-surface border border-border-main text-text-secondary rounded-lg hover:bg-gray-50 transition-colors font-bold uppercase text-[9px] tracking-widest shadow-sm"
          >
            <FileDown className="w-3.5 h-3.5 text-primary" />
            <span>Exportar Excel</span>
          </button>
          <span className="text-[10px] font-bold text-text-secondary uppercase tracking-[0.2em]">{new Date().toLocaleDateString('pt-BR')}</span>
        </div>
      </div>
      
      <div className="space-y-3">
        {sales.map((sale) => (
          <div key={sale.id} className="bg-surface p-5 rounded-xl border border-border-main flex items-center justify-between hover:shadow-md transition-all group">
            <div className="flex items-center space-x-5">
              <div className="p-3 bg-gray-50 border border-border-main rounded-xl group-hover:bg-primary/5 group-hover:border-primary/20 transition-colors">
                {getMethodIcon(sale.paymentMethod)}
              </div>
              <div>
                <p className="font-bold text-text-main text-sm uppercase tracking-tight">{sale.partCode}</p>
                <p className="text-[10px] text-text-secondary font-bold uppercase tracking-widest opacity-60">
                  {new Date(sale.date).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} • {sale.paymentMethod}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="font-bold text-lg text-text-main tracking-tight">R$ {sale.value.toFixed(2)}</p>
                {isAdminView && <p className="text-[9px] text-primary font-bold uppercase tracking-tighter">{sale.employeeName}</p>}
              </div>
              <button 
                onClick={() => handleDeleteSale(sale.id)}
                className="p-2 text-text-secondary hover:text-red-600 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                title="Excluir Registro"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
        {sales.length === 0 && (
          <div className="text-center py-20 border-2 border-dashed border-border-main rounded-2xl opacity-40">
             <Banknote className="w-12 h-12 mx-auto mb-3" />
             <p className="text-xs font-bold uppercase tracking-widest">Nenhuma venda registrada hoje</p>
          </div>
        )}
      </div>

      {/* FAB - Add Sale */}
      <button
        onClick={() => setIsAddSaleOpen(true)}
        className="fixed right-8 bottom-8 w-14 h-14 bg-primary text-white rounded-full shadow-2xl flex items-center justify-center hover:bg-primary-dark hover:scale-110 active:scale-95 transition-all z-40 border border-white/20"
      >
        <Plus className="w-8 h-8" />
      </button>

      {/* Admin Login Dialog */}
      <AnimatePresence>
        {showAdminLogin && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowAdminLogin(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="relative bg-surface p-8 rounded-2xl border border-border-main w-full max-w-sm shadow-2xl text-center">
              <h3 className="text-xl font-bold mb-2 uppercase tracking-tight text-text-main">Modo Administrativo</h3>
              <p className="text-text-secondary text-sm mb-6 font-medium">Digite o código master para visualizar o histórico completo de vendas.</p>
              <input 
                type="password" 
                value={adminCode}
                onChange={(e) => setAdminCode(e.target.value)}
                placeholder="****"
                className="w-full px-4 py-4 bg-gray-50 border border-border-main rounded-xl mb-6 text-center font-black tracking-[0.5em] outline-none focus:border-primary transition-all"
              />
              <button 
                onClick={handleAdminVerify}
                className="w-full bg-primary text-white font-bold py-4 rounded-xl shadow-lg uppercase text-xs tracking-widest hover:bg-primary-dark transition-all"
              >
                Liberar Acesso
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Sale Dialog */}
      <AnimatePresence>
        {isAddSaleOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsAddSaleOpen(false)} className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <motion.div initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 50, opacity: 0 }} className="relative bg-surface border border-border-main w-full max-w-md rounded-2xl p-8 shadow-2xl overflow-y-auto max-h-[90vh]">
              <h2 className="text-2xl font-bold text-text-main uppercase tracking-tight mb-2">Registrar Venda</h2>
              <p className="text-text-secondary text-xs mb-8 font-medium">Gere o cupom de saída do estoque para a peça vendida.</p>
              
              <div className="space-y-6">
                <div>
                  <label className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-1.5 block">Identificação da Peça</label>
                  <input 
                    type="text" 
                    value={newSale.partCode}
                    onChange={(e) => setNewSale({...newSale, partCode: e.target.value})}
                    className="w-full px-4 py-4 bg-gray-50 border border-border-main rounded-xl outline-none focus:border-primary font-mono font-bold text-sm tracking-tight" 
                    placeholder="EX: PT-1234-A" 
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-1.5 block">Valor Bruto da Venda</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-text-secondary">R$</span>
                    <input 
                      type="number" 
                      step="0.01" 
                      value={newSale.value || ''}
                      onChange={(e) => setNewSale({...newSale, value: parseFloat(e.target.value)})}
                      className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-border-main rounded-xl outline-none focus:border-primary font-bold text-2xl tracking-tighter" 
                      placeholder="0,00" 
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-text-secondary uppercase tracking-widest mb-2 block">Forma de Recebimento</label>
                  <div className="grid grid-cols-3 gap-3">
                    {PAYMENT_METHODS.map(m => (
                      <button 
                        key={m} 
                        onClick={() => setNewSale({...newSale, paymentMethod: m})}
                        className={cn(
                          "py-3 rounded-lg border flex flex-col items-center justify-center gap-1 transition-all",
                          newSale.paymentMethod === m 
                            ? "border-primary bg-primary text-white shadow-md shadow-primary/20" 
                            : "border-border-main bg-gray-50 text-text-secondary hover:border-primary hover:text-primary"
                        )}
                      >
                        <span className="text-[9px] font-black uppercase tracking-widest">{m}</span>
                      </button>
                    ))}
                  </div>
                </div>
                
                <div className="pt-4 flex gap-3">
                   <button 
                    onClick={() => setIsAddSaleOpen(false)}
                    className="flex-1 py-4 border border-border-main text-text-secondary font-bold rounded-xl hover:bg-gray-50 transition-all uppercase text-xs tracking-widest"
                  >
                    Voltar
                  </button>
                  <button 
                    onClick={handleAddSale}
                    className="flex-[2] bg-primary text-white font-bold py-4 rounded-xl shadow-xl shadow-primary/20 active:scale-95 transition-all uppercase text-xs tracking-widest hover:bg-primary-dark"
                  >
                    Confirmar Saída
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
