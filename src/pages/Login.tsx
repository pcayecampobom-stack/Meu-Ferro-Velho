import { auth, loginWithGoogle } from '../lib/firebase';
import { UserProfile } from '../types';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { LogIn } from 'lucide-react';
import { motion } from 'motion/react';

interface LoginProps {
  setUser: (user: UserProfile) => void;
}

export default function Login({ setUser }: LoginProps) {
  const handleGoogleLogin = async () => {
    try {
      const user = await loginWithGoogle();
      if (user) {
        // Check if profile exists in Firestore
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        
        let profile: UserProfile;
        
        if (!userSnap.exists()) {
          // Create new profile
          profile = {
            uid: user.uid,
            displayName: user.displayName || 'Sem Nome',
            email: user.email || '',
            isAdmin: user.email === 'pcaye.campobom@gmail.com', // Initial admin
            hasEnteredUploadCode: false
          };
          await setDoc(userRef, profile);
        } else {
          profile = userSnap.data() as UserProfile;
        }
        
        setUser(profile);
      }
    } catch (error: any) {
      console.error("Login component error:", error);
      alert('Falha ao entrar com Google: ' + (error?.message || 'Erro desconhecido'));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full"
      >
        <div className="bg-surface rounded-2xl shadow-2xl p-10 text-center border border-border-main relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-primary"></div>
          
          <div className="w-20 h-20 bg-primary rounded-xl flex items-center justify-center mx-auto mb-8 shadow-xl shadow-primary/20 rotate-3">
            <LogIn className="text-white w-10 h-10 -rotate-3" />
          </div>
          
          <h1 className="text-3xl font-bold text-text-main mb-3 tracking-tight uppercase">Portal de Acesso</h1>
          <p className="text-text-secondary text-sm mb-10 font-medium">Gestão Corporativa de Estoque e Operações.</p>
          
          <button
            onClick={handleGoogleLogin}
            className="w-full py-4 bg-surface border border-border-main hover:border-primary rounded-xl flex items-center justify-center space-x-4 transition-all group active:scale-95 shadow-sm"
          >
            <div className="bg-white p-1.5 rounded-lg shadow-sm">
              <img 
                src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" 
                alt="Google" 
                className="w-6 h-6"
                referrerPolicy="no-referrer"
              />
            </div>
            <span className="text-text-main font-bold uppercase text-xs tracking-widest group-hover:text-primary">Autenticação Corporativa</span>
          </button>
          
          <p className="mt-10 text-[10px] text-text-secondary uppercase tracking-widest font-bold opacity-40">
            Acesso Restrito a Colaboradores
          </p>
        </div>
        
        <div className="mt-8 text-center">
          <p className="text-[10px] text-text-secondary font-bold uppercase tracking-[0.25em] opacity-40">Infraestrutura em Nuvem • v1.4.2</p>
        </div>
      </motion.div>
    </div>
  );
}
