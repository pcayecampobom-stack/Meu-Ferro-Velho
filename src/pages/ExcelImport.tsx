import { useState, useCallback, ChangeEvent, useRef } from 'react';
import { FileSpreadsheet, Upload, Check, AlertCircle, Trash2, ArrowRight, Table, Database, Loader2, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';
import { cn } from '../lib/utils';
import { db, auth } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';

type ImportType = 'vehicle' | 'part';

export default function ExcelImport() {
  const [data, setData] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState('');
  const [importType, setImportType] = useState<ImportType>('vehicle');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState({ current: 0, total: 0 });
  const [syncResult, setSyncResult] = useState<{ success: boolean; message: string } | null>(null);
  const [showPreviewTable, setShowPreviewTable] = useState(false);

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement> | DragEvent) => {
    let file: File | undefined;
    
    if ('target' in e && (e.target as HTMLInputElement).files) {
      file = (e.target as HTMLInputElement).files?.[0];
    } else if ('dataTransfer' in e && e.dataTransfer) {
      file = e.dataTransfer.files[0];
    }

    if (!file) return;
    setFileName(file.name);
    setSyncResult(null);
    setShowPreviewTable(false);

    const reader = new FileReader();
    reader.onload = (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const jsonData = XLSX.utils.sheet_to_json(ws, { header: 1 });
      
      if (jsonData.length > 0) {
        setHeaders(jsonData[0] as string[]);
        setData(jsonData.slice(1));
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleSync = async () => {
    if (data.length === 0) return;
    
    setIsSyncing(true);
    setSyncProgress({ current: 0, total: data.length });
    
    try {
      const colName = importType === 'vehicle' ? 'vehicles' : 'parts';
      const colRef = collection(db, colName);
      
      for (let i = 0; i < data.length; i++) {
        const row = data[i];
        const item: any = {
          createdAt: serverTimestamp(),
          createdBy: auth.currentUser?.uid
        };

        // Basic mapping based on column index
        if (importType === 'vehicle') {
          item.brand = row[0] || 'Desconhecido';
          item.model = row[1] || 'Desconhecido';
          item.year = Number(row[2]) || new Date().getFullYear();
          item.color = row[3] || 'Desconhecida';
          item.internalCode = String(row[4] || `V${Date.now()}`);
          if (row[5]) item.plate = String(row[5]);
        } else {
          item.name = row[0] || 'Peça Sem Nome';
          item.internalCode = String(row[1] || `P${Date.now()}`);
          item.category = row[2] || 'Outros';
          item.notes = row[3] || '';
          item.vehicleId = row[4] || 'unlinked';
          item.photos = [];
          item.status = 'available';
        }

        await addDoc(colRef, item);
        setSyncProgress(prev => ({ ...prev, current: i + 1 }));
      }
      
      setSyncResult({ success: true, message: `${data.length} registros sincronizados com sucesso!` });
      setData([]);
      setHeaders([]);
    } catch (error: any) {
      console.error("Sync error:", error);
      setSyncResult({ success: false, message: `Erro na sincronização: ${error.message}` });
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <header className="mb-10 flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-text-main tracking-tight uppercase leading-none mb-1">Listas de Importação</h1>
          <p className="text-text-secondary text-sm font-medium">Gestão de planilhas e entrada em massa de dados no sistema.</p>
        </div>
        {data.length > 0 && (
           <div className="flex bg-surface border border-border-main rounded-xl p-1 shadow-sm">
             <button 
               onClick={() => setImportType('vehicle')}
               className={cn(
                 "px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all",
                 importType === 'vehicle' ? "bg-primary text-white shadow-md shadow-primary/20" : "text-text-secondary hover:bg-gray-100"
               )}
             >
               Veículos
             </button>
             <button 
               onClick={() => setImportType('part')}
               className={cn(
                 "px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all",
                 importType === 'part' ? "bg-primary text-white shadow-md shadow-primary/20" : "text-text-secondary hover:bg-gray-100"
               )}
             >
               Peças
             </button>
           </div>
        )}
      </header>

      {syncResult && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }} 
          animate={{ opacity: 1, y: 0 }}
          className={cn(
            "mb-8 p-4 rounded-xl border flex items-center space-x-3",
            syncResult.success ? "bg-green-50 border-green-200 text-green-700" : "bg-red-50 border-red-200 text-red-700"
          )}
        >
          {syncResult.success ? <Check className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          <span className="font-bold uppercase text-[10px] tracking-widest">{syncResult.message}</span>
        </motion.div>
      )}

      {!data.length ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleFileUpload(e as any); }}
          className={cn(
            "border-2 border-dashed rounded-2xl p-16 transition-all flex flex-col items-center justify-center min-h-[450px] cursor-pointer shadow-sm group",
            isDragging ? "border-primary bg-primary/5 scale-[0.99]" : "border-border-main bg-surface hover:border-primary/50"
          )}
          onClick={() => document.getElementById('file-upload')?.click()}
        >
          <div className="w-24 h-24 bg-primary/10 rounded-xl flex items-center justify-center mb-8 shadow-inner group-hover:scale-110 transition-transform">
            <FileSpreadsheet className="w-12 h-12 text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-text-main mb-3 uppercase tracking-tight">Deposite seu Arquivo</h2>
          <p className="text-text-secondary mb-10 max-w-sm text-center text-sm font-medium opacity-70">Estrutura recomendada: .XLSX ou .CSV. Certifique-se de que os cabeçalhos estão na primeira linha.</p>
          <button className="bg-primary text-white px-10 py-5 rounded-xl font-bold shadow-xl shadow-primary/20 flex items-center space-x-3 uppercase text-xs tracking-widest hover:bg-primary-dark transition-all">
            <Upload className="w-4 h-4" />
            <span>Procurar no Computador</span>
          </button>
          <input 
            type="file" 
            id="file-upload" 
            className="hidden" 
            accept=".xlsx, .xls, .csv" 
            onChange={handleFileUpload}
          />
        </motion.div>
      ) : (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-8"
        >
          <button 
            onClick={() => setShowPreviewTable(!showPreviewTable)}
            className="flex items-center justify-between w-full bg-surface p-6 rounded-2xl border border-border-main shadow-sm hover:border-primary transition-all group"
          >
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-status-available/10 text-status-available rounded-xl flex items-center justify-center border border-status-available/20 shadow-sm transition-transform group-hover:scale-110">
                <Check className="w-7 h-7" />
              </div>
              <div className="text-left">
                <p className="font-bold text-text-main text-lg uppercase tracking-tight">{fileName}</p>
                <p className="text-[10px] text-text-secondary uppercase tracking-[0.2em] font-bold opacity-60">{data.length} registros prontos • {showPreviewTable ? 'Clique para ocultar' : 'Clique para visualizar dados'}</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
               <button 
                disabled={isSyncing}
                onClick={(e) => { e.stopPropagation(); setData([]); setHeaders([]); }}
                className="text-status-sold hover:bg-status-sold/5 p-3 rounded-xl transition-all border border-transparent hover:border-status-sold/20 disabled:opacity-30"
              >
                <Trash2 className="w-5 h-5" />
              </button>
              <ChevronRight className={cn("w-6 h-6 text-text-secondary transition-transform", showPreviewTable ? "rotate-90" : "")} />
            </div>
          </button>

          <AnimatePresence>
            {showPreviewTable && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="bg-surface rounded-xl border border-border-main overflow-hidden shadow-sm"
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-gray-50/50 border-b border-border-main">
                        {headers.map((h, i) => (
                          <th key={i} className="px-6 py-4 text-[10px] font-bold text-text-secondary uppercase tracking-[0.2em] whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-main/50">
                      {data.slice(0, 10).map((row, i) => (
                        <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                          {row.map((cell: any, j: number) => (
                            <td key={j} className="px-6 py-4 text-xs text-text-main font-medium">{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {data.length > 10 && (
                    <div className="p-4 text-center text-[10px] font-bold text-text-secondary uppercase tracking-widest bg-gray-50/30 border-t border-border-main opacity-50">
                      Visualizando 10 de {data.length} linhas importadas
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex flex-col items-end space-y-4">
            {isSyncing && (
               <div className="w-full max-w-xs">
                 <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-text-secondary mb-1">
                   <span>Sincronizando...</span>
                   <span>{syncProgress.current} / {syncProgress.total}</span>
                 </div>
                 <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                   <motion.div 
                     initial={{ width: 0 }}
                     animate={{ width: `${(syncProgress.current / syncProgress.total) * 100}%` }}
                     className="h-full bg-primary"
                   />
                 </div>
               </div>
            )}
            <button 
              onClick={handleSync}
              disabled={isSyncing}
              className="bg-primary text-white px-12 py-5 rounded-xl font-bold shadow-2xl shadow-primary/20 flex items-center space-x-3 hover:scale-105 active:scale-95 transition-all uppercase text-xs tracking-widest hover:bg-primary-dark disabled:bg-gray-300 disabled:shadow-none"
            >
              {isSyncing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Sincronizando Dados</span>
                </>
              ) : (
                <>
                   <Database className="w-4 h-4" />
                   <span>Iniciar Sincronização</span>
                   <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </div>
        </motion.div>
      )}

      <div className="mt-16 p-8 bg-surface rounded-2xl border border-border-main flex items-start space-x-5 shadow-sm">
        <div className="p-3 bg-primary/5 rounded-xl">
          <AlertCircle className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h4 className="font-bold text-text-main uppercase text-xs tracking-widest mb-2">Protocolo de Importação</h4>
          <div className="space-y-4 text-sm text-text-secondary leading-relaxed font-medium">
            <p>
              Escolha se está importando <span className="text-primary font-bold uppercase">Veículos</span> ou <span className="text-primary font-bold uppercase">Peças</span> no seletor superior antes de sincronizar.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-xl border border-border-main">
                <p className="font-bold text-text-main text-[10px] uppercase mb-2">Padrão p/ Veículos:</p>
                <code className="text-[10px] text-primary">Marca | Modelo | Ano | Cor | Código | Placa</code>
              </div>
              <div className="p-4 bg-gray-50 rounded-xl border border-border-main">
                <p className="font-bold text-text-main text-[10px] uppercase mb-2">Padrão p/ Peças:</p>
                <code className="text-[10px] text-primary">Nome | Código | Categoria | Notas | ID Veículo</code>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
