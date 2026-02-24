
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { UserRole, AppData, Player, Transaction } from './types';
import { loadData, saveData } from './storage';
import { Icons } from './constants';

// --- Utils ---

const getContrastColor = (hex?: string) => {
  if (!hex) return '#ffffff';
  const color = hex.replace('#', '');
  const r = parseInt(color.slice(0, 2), 16);
  const g = parseInt(color.slice(2, 4), 16);
  const b = parseInt(color.slice(4, 6), 16);
  const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
  return (yiq >= 128) ? '#0f172a' : '#f8fafc';
};

// --- Sub-componente de Edição de Imagem ---

const ImageEditor: React.FC<{ 
  src: string; 
  onConfirm: (base64: string) => void; 
  onCancel: () => void 
}> = ({ src, onConfirm, onCancel }) => {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.src = src;
    img.onload = () => {
      imageRef.current = img;
      draw();
    };
  }, [src]);

  const draw = () => {
    const canvas = canvasRef.current;
    const img = imageRef.current;
    if (!canvas || !img) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 400;
    canvas.width = size;
    canvas.height = size;

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    
    ctx.translate(size / 2 + offset.x, size / 2 + offset.y);
    ctx.scale(zoom, zoom);

    const scale = Math.max(size / img.width, size / img.height);
    const drawWidth = img.width * scale;
    const drawHeight = img.height * scale;
    
    ctx.drawImage(img, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
    ctx.restore();
  };

  useEffect(() => {
    draw();
  }, [zoom, offset]);

  const handleStart = (clientX: number, clientY: number) => {
    setIsDragging(true);
    setLastPos({ x: clientX, y: clientY });
  };

  const handleMove = (clientX: number, clientY: number) => {
    if (!isDragging) return;
    const dx = clientX - lastPos.x;
    const dy = clientY - lastPos.y;
    setOffset(prev => ({ x: prev.x + dx, y: prev.y + dy }));
    setLastPos({ x: clientX, y: clientY });
  };

  const handleEnd = () => {
    setIsDragging(false);
  };

  const handleConfirm = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      onConfirm(canvas.toDataURL('image/jpeg', 0.8));
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950 z-[300] flex flex-col items-center justify-center p-6 animate-in fade-in duration-300">
      <h3 className="text-white text-2xl font-black mb-2 uppercase tracking-tighter">Ajustar Imagem</h3>
      <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-8">Arraste para posicionar e use o zoom</p>
      
      <div 
        className="relative w-full max-w-[400px] aspect-square rounded-[2rem] overflow-hidden border-8 border-white/10 shadow-2xl bg-black flex items-center justify-center cursor-move touch-none"
        onMouseDown={(e) => handleStart(e.clientX, e.clientY)}
        onMouseMove={(e) => handleMove(e.clientX, e.clientY)}
        onMouseUp={handleEnd}
        onMouseLeave={handleEnd}
        onTouchStart={(e) => handleStart(e.touches[0].clientX, e.touches[0].clientY)}
        onTouchMove={(e) => handleMove(e.touches[0].clientX, e.touches[0].clientY)}
        onTouchEnd={handleEnd}
      >
        <canvas ref={canvasRef} className="w-full h-full object-cover pointer-events-none" />
      </div>

      <div className="w-full max-w-sm mt-10 space-y-8">
        <div className="space-y-4">
          <div className="flex justify-between text-white text-[10px] font-black uppercase tracking-widest px-2">
            <span>Zoom</span>
            <span>{Math.round(zoom * 100)}%</span>
          </div>
          <input 
            type="range" min="1" max="5" step="0.01" value={zoom} 
            onChange={(e) => setZoom(parseFloat(e.target.value))}
            className="w-full h-3 bg-slate-800 rounded-full appearance-none accent-emerald-500 cursor-pointer"
          />
        </div>
      </div>

      <div className="flex gap-4 w-full max-w-sm mt-12">
        <button onClick={onCancel} className="flex-1 bg-slate-800 text-white font-black py-5 rounded-[2rem] uppercase tracking-widest text-xs hover:bg-slate-700 transition-all">Cancelar</button>
        <button onClick={handleConfirm} className="flex-1 bg-emerald-600 text-white font-black py-5 rounded-[2rem] uppercase tracking-widest text-xs shadow-xl hover:bg-emerald-500 transition-all">Confirmar</button>
      </div>
    </div>
  );
};

// --- View Components ---

const ProfileView: React.FC<{ data: AppData; setData: (d: AppData) => void; isAdmin: boolean; mainTextColor: string }> = ({ data, setData, isAdmin, mainTextColor }) => {
  const [showPhotoMenu, setShowPhotoMenu] = useState(false);
  const [tempPhoto, setTempPhoto] = useState<string | null>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setTempPhoto(reader.result as string);
        setShowPhotoMenu(false);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-6 duration-500">
      {tempPhoto && (
        <ImageEditor 
          src={tempPhoto} 
          onConfirm={(base64) => { setData({ ...data, adminPhoto: base64 }); setTempPhoto(null); }}
          onCancel={() => setTempPhoto(null)}
        />
      )}

      <div className="bg-white dark:bg-slate-900 rounded-[3rem] shadow-2xl border-4 border-slate-200 dark:border-slate-800 overflow-hidden">
        <div style={{ backgroundColor: data.primaryColor }} className="h-40 relative flex items-end justify-center">
          <div className="relative group">
            <div className="w-40 h-40 rounded-full border-8 border-white dark:border-slate-900 overflow-hidden bg-slate-100 shadow-2xl translate-y-16 relative">
              {data.adminPhoto ? (
                <img src={data.adminPhoto} className="w-full h-full object-cover" alt="Perfil" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-300 bg-slate-100 dark:bg-slate-800 scale-150">
                  <Icons.User />
                </div>
              )}
            </div>
            
            {isAdmin && (
              <button 
                onClick={() => setShowPhotoMenu(true)}
                style={{ backgroundColor: data.primaryColor, color: getContrastColor(data.primaryColor) }}
                className="absolute bottom-[-50px] right-0 p-3 rounded-2xl shadow-xl hover:opacity-90 transition-all border-4 border-white dark:border-slate-900 transform group-hover:scale-110"
              >
                <Icons.Camera />
              </button>
            )}
          </div>
        </div>

        <div className="pt-20 pb-12 px-8 text-center">
          <h3 className="text-4xl font-black text-slate-950 dark:text-white tracking-tight">{data.adminName}</h3>
          <span style={{ backgroundColor: `${data.primaryColor}20`, color: data.primaryColor }} className="inline-block mt-2 px-4 py-1 rounded-full font-black text-xs uppercase tracking-widest">
            {isAdmin ? '🛡️ Administrador do Grupo' : '🏃 Atleta / Visitante'}
          </span>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
            <div className="p-6 bg-slate-50 dark:bg-slate-950 rounded-3xl border-2 border-slate-100 dark:border-slate-800 flex flex-col items-center">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Contato</span>
              <p className="text-xl font-black text-slate-950 dark:text-white">{data.adminPhone || 'Não informado'}</p>
            </div>
            <div className="p-6 bg-slate-50 dark:bg-slate-950 rounded-3xl border-2 border-slate-100 dark:border-slate-800 flex flex-col items-center">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Senha Acesso</span>
              <p className="text-xl font-black text-slate-950 dark:text-white tracking-widest">{data.groupAccessPassword}</p>
            </div>
            <div className="p-6 bg-slate-50 dark:bg-slate-950 rounded-3xl border-2 border-slate-100 dark:border-slate-800 flex flex-col items-center">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Arena Atual</span>
              <p className="text-xl font-black text-slate-950 dark:text-white truncate w-full">{data.arenaName}</p>
            </div>
          </div>
          
          <div className="mt-10 p-8 bg-slate-900 rounded-[2rem] text-left border-b-4" style={{ borderColor: data.primaryColor }}>
             <h4 className="text-xs font-black uppercase tracking-widest mb-4" style={{ color: data.primaryColor }}>Sobre o Organizador</h4>
             <p className="text-white font-medium text-lg leading-relaxed italic">"{data.adminBio}"</p>
          </div>
        </div>
      </div>

      {showPhotoMenu && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-[200] flex items-end md:items-center justify-center p-6 animate-in fade-in duration-300">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-[2.5rem] overflow-hidden shadow-2xl animate-in slide-in-from-bottom-10">
            <div className="p-8 border-b-2 border-slate-100 dark:border-slate-800">
              <h4 className="text-xl font-black text-slate-950 dark:text-white text-center uppercase tracking-tighter">Alterar Foto</h4>
            </div>
            <div className="p-4 space-y-3">
              <button onClick={() => cameraInputRef.current?.click()} className="w-full flex items-center gap-4 p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800 hover:border-emerald-500 transition-all text-left">
                <div style={{ backgroundColor: `${data.primaryColor}20`, color: data.primaryColor }} className="p-3 rounded-xl"><Icons.Camera /></div>
                <div>
                  <p className="font-black text-slate-950 dark:text-white">Tirar Foto</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Usar a câmera do aparelho</p>
                </div>
              </button>
              <button onClick={() => galleryInputRef.current?.click()} className="w-full flex items-center gap-4 p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800 hover:border-emerald-500 transition-all text-left">
                <div className="p-3 bg-blue-100 dark:bg-blue-900/40 text-blue-600 rounded-xl"><Icons.Gallery /></div>
                <div>
                  <p className="font-black text-slate-950 dark:text-white">Escolher da Galeria</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Ver fotos do dispositivo</p>
                </div>
              </button>
              <button onClick={() => setShowPhotoMenu(false)} className="w-full p-5 text-slate-400 font-black uppercase text-xs tracking-[0.2em] hover:text-slate-600 transition-all">Cancelar</button>
            </div>
            <input ref={cameraInputRef} type="file" accept="image/*" capture="user" className="hidden" onChange={handlePhotoSelection} />
            <input ref={galleryInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoSelection} />
          </div>
        </div>
      )}
    </div>
  );
};

const StatsView: React.FC<{ data: AppData; mainTextColor: string }> = ({ data, mainTextColor }) => {
  const sortedScorers = useMemo(() => [...data.players].sort((a, b) => b.goals - a.goals), [data.players]);
  const sortedPunished = useMemo(() => [...data.players].sort((a, b) => (b.yellowCards + b.redCards * 2) - (a.yellowCards + a.redCards * 2)), [data.players]);
  const sortedHighlights = useMemo(() => [...data.players].sort((a, b) => (b.lineHighlights || 0) - (a.lineHighlights || 0)), [data.players]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-10">
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
        {/* Top Artilharia */}
        <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 border-4 border-slate-100 dark:border-slate-800 shadow-2xl">
          <h3 style={{ color: data.primaryColor }} className="text-2xl font-black mb-8 flex items-center gap-3 uppercase tracking-tighter">
            <div style={{ backgroundColor: `${data.primaryColor}20` }} className="p-3 rounded-2xl"><Icons.Soccer /></div> Top Artilharia
          </h3>
          <div className="space-y-4">
            {sortedScorers.slice(0, 4).map((p, i) => (
              <div key={p.id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-4">
                  <span className={`text-2xl font-black ${i === 0 ? 'text-yellow-500' : 'text-slate-300'}`}>#{i+1}</span>
                  <img src={p.photo} style={{ borderColor: data.primaryColor }} className="w-12 h-12 rounded-full border-2 object-cover" />
                  <span className="font-black text-slate-950 dark:text-white text-lg">{p.nickname || p.name}</span>
                </div>
                <span style={{ backgroundColor: data.primaryColor, color: getContrastColor(data.primaryColor) }} className="px-4 py-2 rounded-xl font-black">{p.goals} GOLS</span>
              </div>
            ))}
          </div>
        </div>

        {/* Linha Destaque */}
        <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 border-4 border-slate-100 dark:border-slate-800 shadow-2xl">
          <h3 className="text-2xl font-black mb-8 flex items-center gap-3 text-yellow-600 dark:text-yellow-500 uppercase tracking-tighter">
            <div className="p-3 bg-yellow-100 dark:bg-yellow-900/40 rounded-2xl"><Icons.Star filled /></div> Ranking Destaques
          </h3>
          <div className="space-y-4">
            {sortedHighlights.slice(0, 4).map((p, i) => (
              <div key={p.id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-4">
                  <span className={`text-2xl font-black ${i === 0 ? 'text-yellow-500' : 'text-slate-300'}`}>#{i+1}</span>
                  <img src={p.photo} className="w-12 h-12 rounded-full border-2 border-yellow-500 object-cover" />
                  <span className="font-black text-slate-950 dark:text-white text-lg">{p.nickname || p.name}</span>
                </div>
                <span className="bg-yellow-500 text-slate-950 px-4 py-2 rounded-xl font-black flex items-center gap-1">
                  {p.lineHighlights || 0} <Icons.Star filled />
                </span>
              </div>
            ))}
          </div>
        </div>
        
        {/* Disciplina */}
        <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] p-8 border-4 border-slate-100 dark:border-slate-800 shadow-2xl">
          <h3 className="text-2xl font-black mb-8 flex items-center gap-3 text-red-700 dark:text-red-500 uppercase tracking-tighter">
            <div className="p-3 bg-red-100 dark:bg-red-900/40 rounded-2xl"><Icons.Users /></div> Disciplina
          </h3>
          <div className="space-y-4">
            {sortedPunished.slice(0, 4).map((p, i) => (
              <div key={p.id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-4">
                  <img src={p.photo} className="w-12 h-12 rounded-full border-2 border-red-500 object-cover" />
                  <span className="font-black text-slate-950 dark:text-white text-lg">{p.nickname || p.name}</span>
                </div>
                <div className="flex gap-2">
                  <span className="bg-yellow-400 text-slate-950 px-3 py-1 rounded-lg font-black text-sm">{p.yellowCards}A</span>
                  <span className="bg-red-600 text-white px-3 py-1 rounded-lg font-black text-sm">{p.redCards}V</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const ArenaView: React.FC<{ data: AppData; isAdmin: boolean; onEditPhoto: () => void; mainTextColor: string }> = ({ data, isAdmin, onEditPhoto, mainTextColor }) => (
  <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-bottom-6 duration-500">
    <div className="bg-white dark:bg-slate-900 rounded-[3rem] shadow-2xl border-4 border-slate-200 dark:border-slate-800 overflow-hidden">
      <div className="h-64 relative group">
        <img src={data.arenaPhoto} alt={data.arenaName} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent"></div>
        
        {isAdmin && (
          <button 
            onClick={onEditPhoto}
            style={{ backgroundColor: data.primaryColor, color: getContrastColor(data.primaryColor) }}
            className="absolute top-4 right-4 p-3 rounded-2xl shadow-xl border-4 border-white dark:border-slate-900 transform transition-all hover:scale-110 opacity-0 group-hover:opacity-100"
          >
            <Icons.Camera />
          </button>
        )}

        <div className="absolute bottom-8 left-8 text-white">
          <h2 className="text-4xl font-black tracking-tight text-shadow-strong uppercase">{data.arenaName}</h2>
          <div style={{ color: data.primaryColor }} className="flex items-center gap-2 mt-1 font-bold uppercase tracking-widest text-xs">
            <Icons.MapPin /> {data.location}
          </div>
        </div>
      </div>
      <div className="p-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
           <div className="p-8 bg-slate-50 dark:bg-slate-950 rounded-3xl border-2 border-slate-100 dark:border-slate-800">
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2">Dia de Jogo</span>
              <p className="text-3xl font-black text-slate-950 dark:text-white">{data.matchDay}</p>
           </div>
           <div className="p-8 bg-slate-50 dark:bg-slate-950 rounded-3xl border-2 border-slate-100 dark:border-slate-800">
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest block mb-2">Horário</span>
              <p className="text-3xl font-black text-slate-950 dark:text-white">{data.matchTime}h - {data.matchEndTime}h</p>
           </div>
        </div>
        <button 
          onClick={() => window.open(`https://www.google.com/maps/search/${encodeURIComponent(data.location)}`, '_blank')}
          style={{ backgroundColor: data.primaryColor, color: getContrastColor(data.primaryColor) }}
          className="w-full mt-8 font-black py-6 rounded-[2rem] text-xl shadow-2xl hover:opacity-90 transition-all flex items-center justify-center gap-4"
        >
          <Icons.GoogleMaps /> VER NO GOOGLE MAPS
        </button>
      </div>
    </div>
  </div>
);

const SettingsView: React.FC<{ data: AppData; setData: (data: AppData) => void; isAdmin: boolean; mainTextColor: string }> = ({ data, setData, isAdmin, mainTextColor }) => {
  const [showAdminPass, setShowAdminPass] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState<{ text: string, type: 'success' | 'error' } | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);
  
  const presets = [
    { primary: '#10b981', bg: '#f8fafc', name: 'Esmeralda' },
    { primary: '#ef4444', bg: '#fef2f2', name: 'Rubi' },
    { primary: '#3b82f6', bg: '#f0f9ff', name: 'Safira' },
    { primary: '#f59e0b', bg: '#fffbeb', name: 'Âmbar' },
    { primary: '#8b5cf6', bg: '#f5f3ff', name: 'Ametista' },
    { primary: '#ec4899', bg: '#fdf2f8', name: 'Quartzo' },
  ];

  const shareUrl = useMemo(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('join', data.groupAccessPassword || '');
    return url.toString();
  }, [data.groupAccessPassword]);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto p-10 bg-white dark:bg-slate-900 rounded-[2rem] border-4 border-slate-100 dark:border-slate-800 text-center shadow-xl">
        <p className="font-black text-slate-400 uppercase tracking-widest text-sm">Apenas administradores podem alterar as configurações do grupo.</p>
      </div>
    );
  }

  const handleUpdatePassword = () => {
    if (!newPassword || newPassword !== confirmNewPassword) {
      setPasswordMsg({ text: 'As senhas não coincidem ou estão vazias.', type: 'error' });
      return;
    }
    setData({ ...data, adminPassword: newPassword, groupAccessPassword: newPassword });
    setPasswordMsg({ text: 'Senha atualizada com sucesso!', type: 'success' });
    setNewPassword('');
    setConfirmNewPassword('');
    setTimeout(() => setPasswordMsg(null), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-6 duration-500 pb-20">
      
      {/* NOVO: Card de Acesso Rápido QR Code */}
      <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-10 border-4 border-slate-100 dark:border-slate-800 shadow-2xl overflow-hidden relative group">
         <div style={{ backgroundColor: `${data.primaryColor}10` }} className="absolute inset-0 -z-10" />
         <div className="flex flex-col md:flex-row items-center gap-10">
            <div className="flex-shrink-0 bg-white p-4 rounded-[2.5rem] shadow-2xl border-4 border-slate-100">
               <img 
                 src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(shareUrl)}`} 
                 alt="QR Code Acesso" 
                 className="w-40 h-40 md:w-48 md:h-48"
               />
            </div>
            <div className="flex-grow text-center md:text-left">
               <h3 style={{ color: data.primaryColor }} className="text-2xl font-black uppercase tracking-tighter mb-2">Acesso Rápido (Sem Senha)</h3>
               <p className="text-slate-400 font-bold mb-8 text-sm leading-relaxed">
                 Compartilhe este QR Code ou link para que atletas e visitantes acompanhem a pelada instantaneamente, sem precisar digitar senha.
               </p>
               <div className="flex flex-col sm:flex-row gap-4">
                  <button 
                    onClick={handleCopyLink}
                    style={{ backgroundColor: data.primaryColor, color: getContrastColor(data.primaryColor) }}
                    className="flex-1 font-black py-4 px-6 rounded-2xl flex items-center justify-center gap-3 shadow-xl hover:opacity-90 transition-all uppercase text-xs tracking-widest"
                  >
                    {copySuccess ? 'LINK COPIADO!' : <><Icons.Share /> COPIAR LINK</>}
                  </button>
                  <button 
                    onClick={() => window.print()}
                    className="flex-1 bg-slate-900 text-white font-black py-4 px-6 rounded-2xl flex items-center justify-center gap-3 shadow-xl hover:bg-black transition-all uppercase text-xs tracking-widest"
                  >
                    🖨️ IMPRIMIR QR
                  </button>
               </div>
            </div>
         </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-[3rem] p-10 border-4 border-slate-100 dark:border-slate-800 shadow-2xl">
        <h2 className="text-3xl font-black mb-10 text-slate-950 dark:text-white uppercase tracking-tighter">Configurações Gerais</h2>
        
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2">Nome do Grupo</label>
              <input 
                type="text" 
                className="w-full p-6 bg-slate-50 dark:bg-slate-950 rounded-3xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-950 dark:text-white outline-none focus:border-emerald-500"
                value={data.groupName}
                onChange={(e) => setData({ ...data, groupName: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2">Acesso Rápido (Convidados)</label>
              <div className="w-full p-6 bg-slate-100 dark:bg-slate-800 rounded-3xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-400 select-none flex items-center justify-between">
                <span>{data.groupAccessPassword?.replace(/./g, '*')}</span>
                <span style={{ color: data.primaryColor }} className="text-[8px] uppercase tracking-widest">Sincronizada com ADM</span>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t-2 border-slate-50 dark:border-slate-800">
             <h3 style={{ color: data.primaryColor }} className="text-xl font-black mb-6 uppercase tracking-tighter flex items-center gap-2">
               🎨 Personalizar Cores
             </h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2">Cor dos Botões</label>
                  <div className="flex items-center gap-4">
                    <input 
                      type="color" 
                      className="w-20 h-20 rounded-2xl border-4 border-white dark:border-slate-800 shadow-xl cursor-pointer"
                      value={data.primaryColor}
                      onChange={(e) => setData({ ...data, primaryColor: e.target.value })}
                    />
                    <div style={{ color: mainTextColor }} className="text-sm font-black uppercase tracking-widest">{data.primaryColor}</div>
                  </div>
                </div>
                <div className="space-y-4">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2">Cor de Fundo</label>
                  <div className="flex items-center gap-4">
                    <input 
                      type="color" 
                      className="w-20 h-20 rounded-2xl border-4 border-white dark:border-slate-800 shadow-xl cursor-pointer"
                      value={data.backgroundColor}
                      onChange={(e) => setData({ ...data, backgroundColor: e.target.value })}
                    />
                    <div style={{ color: mainTextColor }} className="text-sm font-black uppercase tracking-widest">{data.backgroundColor}</div>
                  </div>
                </div>
             </div>
             
             <div className="mt-8 space-y-4">
               <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2">Paleta Sugerida</label>
               <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                 {presets.map(p => (
                   <button
                    key={p.name}
                    onClick={() => setData({ ...data, primaryColor: p.primary, backgroundColor: p.bg })}
                    className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800 hover:border-slate-300 transition-all"
                   >
                     <div className="flex -space-x-2">
                       <div style={{ backgroundColor: p.primary }} className="w-8 h-8 rounded-full border-2 border-white shadow-sm" />
                       <div style={{ backgroundColor: p.bg }} className="w-8 h-8 rounded-full border-2 border-white shadow-sm" />
                     </div>
                     <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">{p.name}</span>
                   </button>
                 ))}
               </div>
             </div>
          </div>

          <div style={{ backgroundColor: `${data.primaryColor}10` }} className="pt-8 border-t-2 border-slate-50 dark:border-slate-800 p-8 rounded-[2rem]">
             <h3 style={{ color: data.primaryColor }} className="text-xl font-black mb-6 uppercase tracking-tighter flex items-center gap-2">
               <Icons.Settings /> MUDAR SENHA DE ACESSO
             </h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2">Nova Senha</label>
                  <input 
                    type="password" 
                    placeholder="DIGITE A NOVA SENHA"
                    className="w-full p-6 bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-950 dark:text-white outline-none focus:border-emerald-500"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2">Confirmar Nova Senha</label>
                  <input 
                    type="password" 
                    placeholder="REPETIR NOVA SENHA"
                    className="w-full p-6 bg-white dark:bg-slate-900 rounded-3xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-950 dark:text-white outline-none focus:border-emerald-500"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                  />
                </div>
             </div>
             {passwordMsg && (
               <p style={{ color: passwordMsg.type === 'success' ? '#10b981' : '#ef4444' }} className={`mt-4 font-black uppercase text-xs text-center`}>
                 {passwordMsg.text}
               </p>
             )}
             <button 
                onClick={handleUpdatePassword}
                style={{ backgroundColor: data.primaryColor, color: getContrastColor(data.primaryColor) }}
                className="w-full mt-6 font-black py-5 rounded-[1.5rem] uppercase tracking-widest text-xs hover:opacity-90 transition-all shadow-lg"
             >
               SALVAR NOVA SENHA (ADM e GRUPO)
             </button>
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-4 text-center italic">* Esta senha será usada para entrar como ADM e para convidados acessarem o grupo.</p>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2">E-mail de Login</label>
            <input 
              type="email" 
              className="w-full p-6 bg-slate-50 dark:bg-slate-950 rounded-3xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-950 dark:text-white outline-none focus:border-emerald-500"
              value={data.adminEmail}
              onChange={(e) => setData({ ...data, adminEmail: e.target.value })}
            />
          </div>

          <div className="space-y-2 pt-6">
            <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2">Tema do App</label>
            <div className="flex gap-4">
               <button 
                onClick={() => setData({ ...data, theme: 'light' })}
                style={data.theme === 'light' ? { backgroundColor: data.primaryColor, color: getContrastColor(data.primaryColor), borderColor: data.primaryColor } : {}}
                className={`flex-1 p-6 rounded-3xl font-black uppercase tracking-widest border-2 transition-all ${data.theme === 'light' ? 'shadow-lg' : 'bg-slate-50 dark:bg-slate-950 text-slate-400 border-slate-100 dark:border-slate-800 hover:border-slate-300'}`}
               >
                 ☀️ Claro
               </button>
               <button 
                onClick={() => setData({ ...data, theme: 'dark' })}
                style={data.theme === 'dark' ? { backgroundColor: data.primaryColor, color: getContrastColor(data.primaryColor), borderColor: data.primaryColor } : {}}
                className={`flex-1 p-6 rounded-3xl font-black uppercase tracking-widest border-2 transition-all ${data.theme === 'dark' ? 'shadow-lg' : 'bg-slate-50 dark:bg-slate-950 text-slate-400 border-slate-100 dark:border-slate-800 hover:border-slate-300'}`}
               >
                 🌙 Escuro
               </button>
            </div>
          </div>

          <div className="pt-8 border-t-2 border-slate-50 dark:border-slate-800">
             <h3 style={{ color: data.primaryColor }} className="text-xl font-black mb-6 uppercase tracking-tighter text-emerald-600">Dados da Arena</h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2">Nome da Arena</label>
                  <input 
                    type="text" 
                    className="w-full p-6 bg-slate-50 dark:bg-slate-950 rounded-3xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-950 dark:text-white outline-none focus:border-emerald-500"
                    value={data.arenaName}
                    onChange={(e) => setData({ ...data, arenaName: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2">Endereço</label>
                  <input 
                    type="text" 
                    className="w-full p-6 bg-slate-50 dark:bg-slate-950 rounded-3xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-950 dark:text-white outline-none focus:border-emerald-500"
                    value={data.location}
                    onChange={(e) => setData({ ...data, location: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2">Dia da Pelada</label>
                  <input 
                    type="text" 
                    className="w-full p-6 bg-slate-50 dark:bg-slate-950 rounded-3xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-950 dark:text-white outline-none focus:border-emerald-500"
                    value={data.matchDay}
                    onChange={(e) => setData({ ...data, matchDay: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2">Início</label>
                    <input 
                      type="time" 
                      className="w-full p-6 bg-slate-50 dark:bg-slate-950 rounded-3xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-950 dark:text-white outline-none focus:border-emerald-500"
                      value={data.matchTime}
                      onChange={(e) => setData({ ...data, matchTime: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2">Fim</label>
                    <input 
                      type="time" 
                      className="w-full p-6 bg-slate-50 dark:bg-slate-950 rounded-3xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-950 dark:text-white outline-none focus:border-emerald-500"
                      value={data.matchEndTime}
                      onChange={(e) => setData({ ...data, matchEndTime: e.target.value })}
                    />
                  </div>
                </div>
             </div>
          </div>

          <div className="pt-8 border-t-2 border-slate-50 dark:border-slate-800">
             <h3 style={{ color: data.primaryColor }} className="text-xl font-black mb-6 uppercase tracking-tighter text-emerald-600">Perfil Público (Admin)</h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2">Nome Visível</label>
                  <input 
                    type="text" 
                    className="w-full p-6 bg-slate-50 dark:bg-slate-950 rounded-3xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-950 dark:text-white outline-none focus:border-emerald-500"
                    value={data.adminName}
                    onChange={(e) => setData({ ...data, adminName: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2">Telefone de Contato</label>
                  <input 
                    type="text" 
                    className="w-full p-6 bg-slate-50 dark:bg-slate-950 rounded-3xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-950 dark:text-white outline-none focus:border-emerald-500"
                    value={data.adminPhone}
                    onChange={(e) => setData({ ...data, adminPhone: e.target.value })}
                  />
                </div>
                <div className="md:col-span-2 space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2">Bio do Administrador</label>
                  <textarea 
                    className="w-full p-6 bg-slate-50 dark:bg-slate-950 rounded-3xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-950 dark:text-white h-32 outline-none focus:border-emerald-500 resize-none"
                    value={data.adminBio}
                    onChange={(e) => setData({ ...data, adminBio: e.target.value })}
                  />
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- Auth View ---

const AuthView: React.FC<{ onLogin: (role: UserRole) => void; data: AppData; mainTextColor: string }> = ({ onLogin, data, mainTextColor }) => {
  const [groupData, setGroupData] = useState<AppData>(loadData());
  const [view, setView] = useState<'login' | 'search' | 'recovery' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [showAccessPass, setShowAccessPass] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [accessPassword, setAccessPassword] = useState('');
  const [isSearched, setIsSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoverySuccess, setRecoverySuccess] = useState(false);

  useEffect(() => {
    const updatedData = loadData();
    setGroupData(updatedData);
    setError(null);
  }, [view]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const currentData = loadData(); 
    const normalizedInputEmail = email.trim().toLowerCase();
    const normalizedStoredEmail = (currentData.adminEmail || '').trim().toLowerCase();
    
    if (!normalizedStoredEmail) {
      setError('Nenhum administrador configurado. Crie uma nova conta.');
      setView('signup');
      return;
    }

    if (normalizedInputEmail === normalizedStoredEmail && password === currentData.adminPassword) {
      onLogin(UserRole.ADM);
    } else {
      setError('E-mail ou senha incorretos.');
    }
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }
    const updatedData = { 
      ...groupData, 
      adminEmail: email.trim().toLowerCase(), 
      adminPassword: password,
      groupAccessPassword: password
    };
    saveData(updatedData);
    setGroupData(updatedData);
    onLogin(UserRole.ADM);
  };

  const handleSearch = () => {
    if (searchTerm.trim()) {
      setIsSearched(true);
      setError(null);
    }
  };

  const handleAccessGroup = () => {
    const currentData = loadData();
    if (accessPassword === currentData.groupAccessPassword || accessPassword === currentData.adminPassword) {
      onLogin(UserRole.ATHLETE_VISITOR);
    } else {
      setError('A senha não confere!');
    }
  };

  const handleRecovery = (e: React.FormEvent) => {
    e.preventDefault();
    const currentData = loadData();
    if (currentData.adminEmail && recoveryEmail.trim().toLowerCase() === currentData.adminEmail.trim().toLowerCase()) {
      setRecoverySuccess(true);
      setError(null);
    } else {
      setError('E-mail não encontrado em nossa base.');
    }
  };

  const handleBackFromSearch = () => {
    if (isSearched) {
      setIsSearched(false);
      setAccessPassword('');
      setError(null);
    } else {
      setView('login');
      setEmail('');
      setPassword('');
    }
  };

  if (view === 'search') {
    return (
      <div style={{ backgroundColor: data.primaryColor }} className="min-h-screen flex flex-col items-center justify-center p-6 animate-in fade-in duration-500">
        <button 
          onClick={handleBackFromSearch} 
          style={{ color: getContrastColor(data.primaryColor) }}
          className="absolute top-6 left-6 font-black bg-white/20 px-6 py-3 rounded-2xl hover:bg-white/30 transition-all uppercase text-xs flex items-center gap-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
          VOLTAR
        </button>
        <div className="text-center mb-12" style={{ color: getContrastColor(data.primaryColor) }}>
          <div className="flex justify-center scale-150 mb-6"><Icons.Soccer /></div>
          <h1 className="text-5xl font-black mb-2 tracking-tighter">BUSCAR PELADA</h1>
          <p className="font-bold opacity-80 uppercase tracking-widest text-sm">Digite o nome do grupo</p>
        </div>
        <div className="w-full max-w-md">
          <div className="relative flex flex-col gap-4">
            <input 
              type="text" 
              placeholder="Ex: Organizados..." 
              className="w-full p-6 rounded-[2rem] text-slate-950 font-black text-xl shadow-2xl outline-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <button onClick={handleSearch} className="bg-yellow-400 text-slate-950 p-6 rounded-[2rem] shadow-xl font-black text-xl hover:bg-yellow-300 transition-all">BUSCAR AGORA</button>
          </div>
          {isSearched && (
            <div className="mt-8 animate-in zoom-in duration-300">
               {groupData && groupData.groupName.toLowerCase().includes(searchTerm.toLowerCase()) ? (
                 <div className="bg-slate-950/40 p-10 rounded-[3rem] border-4 border-white/20 shadow-2xl backdrop-blur-md">
                    <p className="text-xs font-black text-yellow-400 uppercase tracking-widest mb-1">Grupo Localizado</p>
                    <h3 className="text-3xl font-black mb-8 uppercase tracking-tighter text-white">{groupData.groupName}</h3>
                    <div className="space-y-4">
                      <div className="relative">
                        <input 
                          type={showAccessPass ? "text" : "password"} 
                          placeholder="SENHA DE ACESSO" 
                          className="w-full p-6 rounded-2xl text-slate-950 font-black text-2xl tracking-widest text-center"
                          value={accessPassword}
                          onChange={(e) => setAccessPassword(e.target.value)}
                        />
                        <button 
                          type="button" 
                          onClick={() => setShowAccessPass(!showAccessPass)} 
                          className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-600"
                        >
                          {showAccessPass ? <Icons.EyeOff /> : <Icons.Eye />}
                        </button>
                      </div>
                      <button style={{ backgroundColor: data.backgroundColor, color: getContrastColor(data.backgroundColor) }} onClick={handleAccessGroup} className="w-full font-black p-6 rounded-2xl text-xl shadow-xl hover:opacity-90 transition-all">ENTRAR NA PELADA</button>
                      {error && <p className="text-red-400 font-black text-center mt-2 uppercase text-xs">{error}</p>}
                    </div>
                 </div>
               ) : (
                 <div className="text-center p-10 bg-black/30 rounded-[3rem] border-2 border-white/10"><p className="text-xl font-black text-white">NÃO ENCONTRAMOS ESTA PELADA.</p></div>
               )}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (view === 'recovery') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6 animate-in fade-in duration-500">
        <div className="w-full max-w-md bg-white rounded-[4rem] shadow-2xl overflow-hidden border-8 border-slate-900">
          <div style={{ backgroundColor: data.primaryColor }} className="p-12 text-center border-b-8 border-black/10">
            <h2 className="text-4xl font-black mb-2 tracking-tighter uppercase leading-none" style={{ color: getContrastColor(data.primaryColor) }}>RECUPERAR<br/>ACESSO</h2>
            <p className="font-black text-[10px] uppercase tracking-[0.2em] mt-4 opacity-70" style={{ color: getContrastColor(data.primaryColor) }}>Enviaremos instruções para o seu e-mail</p>
          </div>
          <div className="p-10">
            {recoverySuccess ? (
              <div className="text-center space-y-6 py-6 animate-in zoom-in duration-300">
                <div style={{ backgroundColor: `${data.primaryColor}20`, color: data.primaryColor }} className="w-20 h-20 rounded-full mx-auto flex items-center justify-center">
                  <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">LEMBRETE ENVIADO</h3>
                  <p className="text-slate-400 font-bold mt-2 text-sm leading-relaxed">Confira sua caixa de entrada e siga os passos para redefinir sua senha.</p>
                </div>
                <button 
                  onClick={() => { setView('login'); setRecoverySuccess(false); setEmail(''); setPassword(''); }}
                  className="w-full bg-slate-950 text-white font-black p-6 rounded-3xl text-xl hover:bg-black transition-all uppercase"
                >
                  VOLTAR AO LOGIN
                </button>
              </div>
            ) : (
              <form onSubmit={handleRecovery} className="space-y-6">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">E-mail Administrativo</label>
                  <input 
                    required 
                    type="email" 
                    placeholder="DIGITE SEU E-MAIL" 
                    className="w-full p-6 bg-slate-50 rounded-3xl border-2 border-slate-100 font-black text-slate-950 outline-none focus:border-emerald-500 transition-all"
                    value={recoveryEmail}
                    onChange={(e) => setRecoveryEmail(e.target.value)}
                  />
                </div>
                {error && <p className="text-red-500 font-black text-center uppercase text-[10px] tracking-widest">{error}</p>}
                <button type="submit" style={{ backgroundColor: data.primaryColor, color: getContrastColor(data.primaryColor) }} className="w-full font-black p-6 rounded-[2rem] text-xl shadow-2xl hover:opacity-90 transition-all uppercase">ENVIAR LEMBRETE</button>
                <button 
                  type="button"
                  onClick={() => { setView('login'); setEmail(''); setPassword(''); }}
                  className="w-full text-slate-400 font-black text-xs uppercase tracking-widest hover:text-slate-600 transition-all"
                >
                  VOLTAR
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (view === 'signup') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6 animate-in fade-in duration-500">
        <div className="w-full max-w-md bg-white rounded-[4rem] shadow-2xl overflow-hidden border-8 border-slate-900">
          <div style={{ backgroundColor: data.primaryColor }} className="p-12 text-center border-b-8 border-black/10">
            <h2 className="text-4xl font-black mb-2 tracking-tighter uppercase leading-none" style={{ color: getContrastColor(data.primaryColor) }}>NOVO<br/>ADMIN</h2>
            <p className="font-black text-[10px] uppercase tracking-[0.2em] mt-4 opacity-70" style={{ color: getContrastColor(data.primaryColor) }}>Crie seu acesso administrativo único</p>
          </div>
          <form onSubmit={handleSignupSubmit} className="p-10 space-y-6">
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">E-mail de Login</label>
                <input 
                  required
                  type="email" 
                  placeholder="DIGITE SEU E-MAIL" 
                  className="w-full p-6 bg-slate-50 rounded-3xl border-2 border-slate-100 font-black text-slate-950 outline-none focus:border-emerald-500 transition-all" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Definir Senha</label>
                <div className="relative">
                  <input 
                    required
                    type={showPass ? "text" : "password"} 
                    placeholder="********" 
                    className="w-full p-6 bg-slate-50 rounded-3xl border-2 border-slate-100 font-black text-slate-950 outline-none focus:border-emerald-500 transition-all pr-12" 
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowPass(!showPass)} 
                    className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-600"
                  >
                    {showPass ? <Icons.EyeOff /> : <Icons.Eye />}
                  </button>
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Confirmar Senha</label>
                <div className="relative">
                  <input 
                    required
                    type={showConfirmPass ? "text" : "password"} 
                    placeholder="********" 
                    className="w-full p-6 bg-slate-50 rounded-3xl border-2 border-slate-100 font-black text-slate-950 outline-none focus:border-emerald-500 transition-all pr-12" 
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                  <button 
                    type="button" 
                    onClick={() => setShowConfirmPass(!showConfirmPass)} 
                    className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-600"
                  >
                    {showConfirmPass ? <Icons.EyeOff /> : <Icons.Eye />}
                  </button>
                </div>
              </div>
            </div>
            {error && <p className="text-red-500 font-black text-center uppercase text-[10px] tracking-widest">{error}</p>}
            <button type="submit" style={{ backgroundColor: data.primaryColor, color: getContrastColor(data.primaryColor) }} className="w-full font-black p-6 rounded-[2rem] text-xl shadow-2xl hover:opacity-90 transition-all uppercase">CRIAR MEU ACESSO</button>
            {groupData.adminEmail && (
              <button 
                type="button"
                onClick={() => { setView('login'); setEmail(''); setPassword(''); }}
                className="w-full text-slate-400 font-black text-xs uppercase tracking-widest hover:text-slate-600 transition-all text-center"
              >
                VOLTAR AO LOGIN
              </button>
            )}
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6 animate-in fade-in duration-500">
      <div className="w-full max-w-md bg-white rounded-[4rem] shadow-2xl overflow-hidden border-8 border-slate-900">
        <div style={{ backgroundColor: data.primaryColor }} className="p-12 text-center border-b-8 border-black/10">
          <div className="flex justify-center scale-[2] mb-10" style={{ color: getContrastColor(data.primaryColor) }}><Icons.Soccer /></div>
          <h2 className="text-5xl font-black mb-2 tracking-tighter uppercase leading-none" style={{ color: getContrastColor(data.primaryColor) }}>PELADA<br/>MANAGER</h2>
          <p className="font-black text-xs uppercase tracking-[0.3em] mt-4" style={{ color: getContrastColor(data.primaryColor) }}>GESTÃO ESPORTIVA</p>
        </div>
        <form onSubmit={handleLoginSubmit} className="p-10 space-y-6">
          <div className="space-y-4">
            <input 
              required
              type="email" 
              placeholder="E-MAIL" 
              className="w-full p-6 bg-slate-50 rounded-3xl border-2 border-slate-100 font-black text-slate-950 placeholder:text-slate-300 outline-none focus:border-emerald-500 transition-all" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <div className="relative">
              <input 
                required
                type={showPass ? "text" : "password"} 
                placeholder="SENHA" 
                className="w-full p-6 bg-slate-50 rounded-3xl border-2 border-slate-100 font-black text-slate-950 placeholder:text-slate-300 outline-none focus:border-emerald-500 transition-all pr-12" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button 
                type="button" 
                onClick={() => setShowPass(!showPass)} 
                className="absolute right-4 top-1/2 -translate-y-1/2 p-2 text-slate-400 hover:text-slate-600"
              >
                {showPass ? <Icons.EyeOff /> : <Icons.Eye />}
              </button>
            </div>
          </div>
          {error && <p className="text-red-500 font-black text-center uppercase text-[10px] tracking-widest">{error}</p>}
          <button type="submit" style={{ backgroundColor: data.primaryColor, color: getContrastColor(data.primaryColor) }} className="w-full font-black p-6 rounded-[2rem] text-xl shadow-2xl hover:opacity-90 transition-all uppercase">ACESSAR ADM</button>
          
          <div className="flex flex-col gap-4 text-center">
            <button 
              type="button" 
              onClick={() => { setView('signup'); setEmail(''); setPassword(''); }}
              style={{ color: data.primaryColor }}
              className="font-black text-xs uppercase tracking-widest hover:opacity-80 transition-all underline underline-offset-4"
            >
              Criar nova conta ADM
            </button>
            <button 
              type="button" 
              onClick={() => setView('recovery')}
              className="text-slate-400 font-black text-[10px] uppercase tracking-widest hover:text-slate-600 transition-all"
            >
              Esqueci minha senha
            </button>
          </div>

          <div className="flex items-center gap-4 py-2">
            <div className="flex-grow border-t-2 border-slate-100"></div>
            <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">OU</span>
            <div className="flex-grow border-t-2 border-slate-100"></div>
          </div>
          <button type="button" onClick={() => setView('search')} className="w-full bg-slate-950 text-white font-black p-6 rounded-[2rem] text-xl shadow-2xl hover:bg-black transition-all uppercase tracking-tight">SOU ATLETA / VISITANTE</button>
        </form>
      </div>
    </div>
  );
};

// --- Main App Component ---

const App: React.FC = () => {
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [data, setData] = useState<AppData>(loadData());
  const [activeTab, setActiveTab] = useState<'profile' | 'players' | 'stats' | 'financial' | 'arena' | 'settings'>('players');
  const [searchTermPlayers, setSearchTermPlayers] = useState('');
  
  // Lógica de Acesso Automático via QR Code (Query Params)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const joinPass = params.get('join');
    if (joinPass && !userRole) {
      const currentData = loadData();
      if (joinPass === currentData.groupAccessPassword || joinPass === currentData.adminPassword) {
        setUserRole(UserRole.ATHLETE_VISITOR);
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  }, [userRole]);

  const mainTextColor = useMemo(() => getContrastColor(data.backgroundColor), [data.backgroundColor]);

  // Jogadores
  const [isAddPlayerModalOpen, setIsAddPlayerModalOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [modalPhoto, setModalPhoto] = useState<string | null>(null);
  const [tempModalPhoto, setTempModalPhoto] = useState<string | null>(null);
  const [showModalPhotoMenu, setShowModalPhotoMenu] = useState(false);
  const modalGalleryRef = useRef<HTMLInputElement>(null);
  const modalCameraRef = useRef<HTMLInputElement>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [expandedPhoto, setExpandedPhoto] = useState<string | null>(null);

  // Arena Background
  const [showArenaPhotoMenu, setShowArenaPhotoMenu] = useState(false);
  const [tempArenaPhoto, setTempArenaPhoto] = useState<string | null>(null);
  const arenaGalleryRef = useRef<HTMLInputElement>(null);
  const arenaCameraRef = useRef<HTMLInputElement>(null);

  // Financeiro
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [showTransactionDeleteConfirm, setShowTransactionDeleteConfirm] = useState<string | null>(null);

  useEffect(() => {
    saveData(data);
    if (data.theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [data]);

  useEffect(() => {
    if (editingPlayer) {
      setModalPhoto(editingPlayer.photo);
      setShowDeleteConfirm(false);
    } else if (isAddPlayerModalOpen) {
      setModalPhoto(null);
      setShowDeleteConfirm(false);
    }
  }, [editingPlayer, isAddPlayerModalOpen]);

  // Filtragem e ordenação alfabética de jogadores
  const filteredPlayers = useMemo(() => {
    let result = [...data.players];
    if (searchTermPlayers.trim()) {
      const term = searchTermPlayers.toLowerCase();
      result = result.filter(p => 
        p.name.toLowerCase().includes(term) || 
        (p.nickname && p.nickname.toLowerCase().includes(term)) ||
        (p.number && p.number.toString().includes(term)) ||
        (p.position && p.position.toLowerCase().includes(term))
      );
    }
    return result.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  }, [data.players, searchTermPlayers]);

  if (!userRole) return <AuthView onLogin={setUserRole} data={data} mainTextColor={mainTextColor} />;

  const isAdmin = userRole === UserRole.ADM;

  const NavItem: React.FC<{ tab: typeof activeTab; icon: React.ReactNode; label: string }> = ({ tab, icon, label }) => (
    <button 
      onClick={() => setActiveTab(tab)}
      style={{ color: activeTab === tab ? data.primaryColor : undefined }}
      className={`flex flex-col items-center justify-center gap-1 transition-all flex-1 py-1 ${activeTab === tab ? 'scale-110' : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300'}`}
    >
      <div className={`transition-transform duration-300 ${activeTab === tab ? 'scale-125 font-bold' : ''}`}>
        {icon}
      </div>
      <span className={`text-[9px] font-black uppercase tracking-tighter ${activeTab === tab ? 'opacity-100' : 'opacity-60'}`}>{label}</span>
    </button>
  );

  const handleSavePlayer = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const playerId = editingPlayer ? editingPlayer.id : Date.now().toString();
    
    const playerData: Player = {
      id: playerId,
      name: formData.get('name') as string,
      nickname: formData.get('nickname') as string,
      photo: modalPhoto || `https://picsum.photos/seed/${playerId}/200`,
      number: parseInt(formData.get('number') as string),
      position: formData.get('position') as string, 
      goals: parseInt(formData.get('goals') as string) || 0,
      yellowCards: parseInt(formData.get('yellowCards') as string) || 0,
      redCards: parseInt(formData.get('redCards') as string) || 0,
      isHighlight: formData.get('isHighlight') === 'on',
      lineHighlights: parseInt(formData.get('lineHighlights') as string) || 0,
      contribution: parseFloat(formData.get('contribution') as string) || 0,
      cardHistory: editingPlayer ? editingPlayer.cardHistory : []
    };

    if (editingPlayer) {
      setData({
        ...data,
        players: data.players.map(p => p.id === editingPlayer.id ? playerData : p)
      });
      setEditingPlayer(null);
    } else {
      setData({
        ...data,
        players: [...data.players, playerData]
      });
      setIsAddPlayerModalOpen(false);
    }
    setModalPhoto(null);
  };

  const handleModalPhotoSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setTempModalPhoto(reader.result as string);
        setShowModalPhotoMenu(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleArenaPhotoSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setTempArenaPhoto(reader.result as string);
        setShowArenaPhotoMenu(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const confirmDeletePlayer = () => {
    if (editingPlayer) {
      setData({ ...data, players: data.players.filter(p => p.id !== editingPlayer.id) });
      setEditingPlayer(null);
      setShowDeleteConfirm(false);
    }
  };

  const handleSaveTransaction = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const id = editingTransaction ? editingTransaction.id : Date.now().toString();

    const transactionData: Transaction = {
      id,
      description: formData.get('description') as string,
      amount: parseFloat(formData.get('amount') as string),
      date: formData.get('date') as string,
      type: formData.get('type') as 'INCOME' | 'EXPENSE'
    };

    if (editingTransaction) {
      setData({
        ...data,
        transactions: data.transactions.map(t => t.id === editingTransaction.id ? transactionData : t)
      });
    } else {
      setData({
        ...data,
        transactions: [transactionData, ...data.transactions]
      });
    }
    setIsTransactionModalOpen(false);
    setEditingTransaction(null);
  };

  const confirmDeleteTransaction = () => {
    if (showTransactionDeleteConfirm) {
      setData({
        ...data,
        transactions: data.transactions.filter(t => t.id !== showTransactionDeleteConfirm)
      });
      setShowTransactionDeleteConfirm(null);
    }
  };

  return (
    <div 
      style={{ backgroundColor: data.backgroundColor }} 
      className={`min-h-screen transition-colors duration-300 font-sans ${data.theme === 'dark' ? 'dark' : ''}`}
    >
      {/* Header Fixo no Topo */}
      <header className="bg-white dark:bg-slate-900 p-5 sticky top-0 z-50 border-b-2 border-slate-100 dark:border-slate-800 flex justify-between items-center px-8 shadow-sm">
        <div className="flex items-center gap-3">
          <div style={{ color: data.primaryColor }} className="scale-125"><Icons.Soccer /></div>
          <h1 className="text-xl font-black tracking-tighter uppercase leading-none text-slate-900 dark:text-white">{data.groupName}</h1>
        </div>
        <button onClick={() => setUserRole(null)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-all">
          <Icons.LogOut />
        </button>
      </header>

      {/* Conteúdo Principal */}
      <main className="max-w-6xl mx-auto p-6 pb-32">
        {activeTab === 'profile' && <ProfileView data={data} setData={setData} isAdmin={isAdmin} mainTextColor={mainTextColor} />}
        {activeTab === 'players' && (
          <div className="animate-in fade-in duration-500">
             <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                <h2 style={{ borderLeftColor: data.primaryColor, color: mainTextColor }} className="text-3xl font-black uppercase tracking-tighter border-l-8 pl-4">Atletas</h2>
                <div className="flex flex-col md:flex-row items-center gap-4 flex-grow md:max-w-2xl">
                   <div className="relative w-full">
                      <input 
                        type="text" 
                        placeholder="Buscar por nome, número ou posição..." 
                        className="w-full p-4 pl-12 bg-white dark:bg-slate-900 rounded-2xl border-2 border-slate-100 dark:border-slate-800 font-bold text-sm outline-none focus:border-emerald-500 transition-all shadow-sm text-slate-900 dark:text-white"
                        value={searchTermPlayers}
                        onChange={(e) => setSearchTermPlayers(e.target.value)}
                      />
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                      </div>
                   </div>
                   {isAdmin && (
                    <button 
                      onClick={() => setIsAddPlayerModalOpen(true)}
                      style={{ backgroundColor: data.primaryColor, color: getContrastColor(data.primaryColor) }}
                      className="w-full md:w-auto font-black px-8 py-4 rounded-2xl shadow-xl hover:opacity-90 transition-all flex items-center justify-center gap-2 whitespace-nowrap"
                    >
                      <Icons.Plus /> NOVO
                    </button>
                   )}
                </div>
             </div>

             {filteredPlayers.length > 0 ? (
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                 {filteredPlayers.map(p => (
                   <div 
                     key={p.id} 
                     onClick={() => isAdmin && setEditingPlayer(p)}
                     className={`bg-white dark:bg-slate-900 rounded-[2rem] p-6 border-4 border-slate-100 dark:border-slate-800 shadow-xl flex items-center gap-6 relative overflow-hidden group transition-all ${isAdmin ? 'cursor-pointer hover:border-emerald-500/50' : ''}`}
                   >
                      <img 
                        src={p.photo} 
                        onClick={(e) => { e.stopPropagation(); setExpandedPhoto(p.photo); }}
                        className="w-20 h-20 rounded-3xl object-cover border-4 border-white dark:border-slate-800 shadow-lg cursor-zoom-in transition-transform hover:scale-105 active:scale-95" 
                      />
                      <div className="min-w-0 flex-grow">
                        <div className="flex items-center gap-2">
                           <div>
                             <p className="text-xl font-black text-slate-950 dark:text-white truncate tracking-tight leading-tight">{p.nickname || p.name}</p>
                             {p.nickname && <p className="text-[10px] font-bold text-slate-400 truncate -mt-0.5 uppercase tracking-tighter">{p.name}</p>}
                           </div>
                           <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-[10px] font-black text-slate-500 uppercase tracking-tighter ml-auto">#{p.number}</span>
                        </div>
                        <p style={{ color: data.primaryColor }} className="text-xs font-black uppercase tracking-widest mt-1">
                          {p.position || 'Sem Posição'} • R${p.contribution}
                        </p>
                        <div className="flex gap-4 mt-3">
                          <div className="text-center">
                            <span className="block text-[10px] font-black text-slate-400 uppercase leading-none mb-1">Gols</span>
                            <span className="text-lg font-black dark:text-white">{p.goals}</span>
                          </div>
                          <div className="text-center">
                            <span className="block text-[10px] font-black text-slate-400 uppercase leading-none mb-1 text-yellow-500">CA</span>
                            <span className="text-lg font-black text-yellow-500">{p.yellowCards}</span>
                          </div>
                          <div className="text-center">
                            <span className="block text-[10px] font-black text-slate-400 uppercase leading-none mb-1 text-red-500">CV</span>
                            <span className="text-lg font-black text-red-500">{p.redCards}</span>
                          </div>
                          <div className="text-center">
                            <span className="block text-[10px] font-black text-slate-400 uppercase leading-none mb-1 text-yellow-500">
                               <Icons.Star filled />
                            </span>
                            <span className="text-lg font-black dark:text-white">{p.lineHighlights || 0}</span>
                          </div>
                        </div>
                      </div>
                      {p.isHighlight && <div className="absolute top-2 right-2 text-yellow-400 bg-white/50 dark:bg-black/50 p-1 rounded-full"><Icons.Star filled /></div>}
                      {isAdmin && (
                        <div className="absolute inset-0 bg-black/5 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity flex items-center justify-center">
                          <span style={{ color: data.primaryColor }} className="bg-white p-2 rounded-full shadow-lg scale-0 group-hover:scale-100 transition-transform duration-300">
                            <Icons.Edit />
                          </span>
                        </div>
                      )}
                   </div>
                 ))}
               </div>
             ) : (
               <div className="p-20 text-center bg-white dark:bg-slate-900 rounded-[3rem] border-4 border-dashed border-slate-100 dark:border-slate-800">
                 <div className="flex justify-center mb-6 text-slate-200 dark:text-slate-800 scale-[2.5]">
                    <Icons.Users />
                 </div>
                 <h3 className="text-2xl font-black text-slate-950 dark:text-white uppercase tracking-tighter">Nenhum atleta encontrado</h3>
                 <p className="text-slate-400 font-bold mt-2">Tente ajustar sua busca por nome, número ou posição.</p>
               </div>
             )}
          </div>
        )}
        {activeTab === 'stats' && <StatsView data={data} mainTextColor={mainTextColor} />}
        {activeTab === 'financial' && (
          <div className="space-y-8 animate-in fade-in duration-500">
             <div className="flex justify-between items-center mb-4">
                <h2 style={{ borderLeftColor: data.primaryColor, color: mainTextColor }} className="text-3xl font-black uppercase tracking-tighter border-l-8 pl-4">Financeiro</h2>
                {isAdmin && (
                  <button 
                    onClick={() => { setEditingTransaction(null); setIsTransactionModalOpen(true); }}
                    style={{ backgroundColor: data.primaryColor, color: getContrastColor(data.primaryColor) }}
                    className="font-black px-6 py-3 rounded-2xl shadow-xl hover:opacity-90 transition-all flex items-center gap-2"
                  >
                    <Icons.Plus /> LANÇAR
                  </button>
                )}
             </div>
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
               <div style={{ borderColor: data.primaryColor }} className="bg-slate-950 text-white p-8 rounded-[2rem] border-b-8 shadow-2xl flex flex-col justify-center items-center text-center">
                  <span className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Caixa Disponível</span>
                  <p className="text-4xl font-black">R$ {data.transactions.reduce((acc, t) => t.type === 'INCOME' ? acc + t.amount : acc - t.amount, 0).toLocaleString('pt-BR')}</p>
               </div>
               <div className="bg-white dark:bg-slate-900 p-8 rounded-[2rem] border-2 border-slate-100 dark:border-slate-800 shadow-xl flex flex-col justify-center items-center text-center">
                  <span className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Total Entradas</span>
                  <p style={{ color: data.primaryColor }} className="text-4xl font-black">R$ {data.transactions.filter(t => t.type === 'INCOME').reduce((acc, t) => acc + t.amount, 0).toLocaleString('pt-BR')}</p>
               </div>
               <div className="bg-white dark:bg-slate-900 p-8 rounded-[2rem] border-2 border-slate-100 dark:border-slate-800 shadow-xl flex flex-col justify-center items-center text-center">
                  <span className="text-xs font-black text-slate-400 uppercase tracking-widest mb-2">Total Saídas</span>
                  <p className="text-4xl font-black text-red-600">R$ {data.transactions.filter(t => t.type === 'EXPENSE').reduce((acc, t) => acc + t.amount, 0).toLocaleString('pt-BR')}</p>
               </div>
             </div>
             <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border-4 border-slate-100 dark:border-slate-800 overflow-hidden shadow-2xl">
                <div className="p-8 border-b-2 border-slate-100 dark:border-slate-800 font-black uppercase text-sm tracking-widest text-slate-400">Histórico de Movimentações</div>
                <div className="divide-y-2 divide-slate-50 dark:divide-slate-800">
                   {data.transactions.map(t => (
                     <div key={t.id} className="p-6 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-950 transition-all group">
                        <div className="flex items-center gap-5">
                           <div style={t.type === 'INCOME' ? { backgroundColor: `${data.primaryColor}20`, color: data.primaryColor } : {}} className={`p-4 rounded-2xl shadow-inner ${t.type === 'INCOME' ? '' : 'bg-red-100 text-red-700'}`}>
                              {t.type === 'INCOME' ? <Icons.Plus /> : <Icons.Dollar />}
                           </div>
                           <div>
                              <p className="text-lg font-black text-slate-950 dark:text-white leading-tight">{t.description}</p>
                              <p className="text-[10px] font-black text-slate-400 uppercase mt-1 tracking-widest">{t.date}</p>
                           </div>
                        </div>
                        <div className="flex items-center gap-4">
                           <p style={t.type === 'INCOME' ? { color: data.primaryColor } : {}} className={`text-xl font-black ${t.type === 'INCOME' ? '' : 'text-red-600'}`}>{t.type === 'INCOME' ? '+' : '-'} R$ {t.amount}</p>
                           {isAdmin && (
                            <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                               <button 
                                 onClick={(e) => { e.stopPropagation(); setEditingTransaction(t); setIsTransactionModalOpen(true); }}
                                 className="p-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-lg"
                               >
                                 <Icons.Edit />
                               </button>
                               <button 
                                 onClick={(e) => { e.stopPropagation(); setShowTransactionDeleteConfirm(t.id); }}
                                 className="p-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-all shadow-lg"
                               >
                                 <Icons.Trash />
                               </button>
                            </div>
                           )}
                        </div>
                     </div>
                   ))}
                </div>
             </div>
          </div>
        )}
        {activeTab === 'arena' && <ArenaView data={data} isAdmin={isAdmin} onEditPhoto={() => setShowArenaPhotoMenu(true)} mainTextColor={mainTextColor} />}
        {activeTab === 'settings' && <SettingsView data={data} setData={setData} isAdmin={isAdmin} mainTextColor={mainTextColor} />}
      </main>

      {/* Modal Foto Ampliada */}
      {expandedPhoto && (
        <div 
          className="fixed inset-0 bg-slate-950/95 backdrop-blur-xl z-[500] flex items-center justify-center p-6 animate-in fade-in zoom-in duration-300"
          onClick={() => setExpandedPhoto(null)}
        >
          <button 
            onClick={() => setExpandedPhoto(null)}
            className="absolute top-8 right-8 bg-white/10 hover:bg-white/20 text-white p-4 rounded-full transition-all border-2 border-white/20"
          >
            <Icons.Close />
          </button>
          <div className="relative max-w-2xl w-full aspect-square rounded-[3rem] overflow-hidden border-8 border-white/10 shadow-2xl">
            <img src={expandedPhoto} className="w-full h-full object-cover" alt="Foto Ampliada" />
          </div>
        </div>
      )}

      {/* Modal Adicionar / Editar Jogador */}
      {(isAddPlayerModalOpen || editingPlayer) && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
           {tempModalPhoto && (
             <ImageEditor 
               src={tempModalPhoto} 
               onConfirm={(base64) => { setModalPhoto(base64); setTempModalPhoto(null); }}
               onCancel={() => setTempModalPhoto(null)}
             />
           )}
           <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-[3rem] shadow-2xl border-8 border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh] relative">
              {showDeleteConfirm && (
                <div className="absolute inset-0 z-50 bg-slate-950/90 backdrop-blur-xl flex items-center justify-center p-8 animate-in zoom-in duration-300">
                   <div className="text-center space-y-8">
                      <div className="w-24 h-24 bg-red-600 text-white rounded-[2rem] mx-auto flex items-center justify-center shadow-2xl shadow-red-500/30 scale-125 mb-10">
                         <Icons.Trash />
                      </div>
                      <div>
                        <h4 className="text-3xl font-black text-white uppercase tracking-tighter">Excluir Atleta?</h4>
                        <p className="text-slate-400 font-bold mt-2 leading-relaxed">Você tem certeza? Os dados e estatísticas<br/>serão perdidos permanentemente.</p>
                      </div>
                      <div className="flex flex-col gap-3">
                         <button 
                           onClick={confirmDeletePlayer}
                           className="w-full bg-red-600 text-white font-black py-6 rounded-[2rem] text-xl shadow-xl hover:bg-red-700 transition-all uppercase"
                         >
                           Sim, Excluir agora
                         </button>
                         <button 
                           onClick={() => setShowDeleteConfirm(false)}
                           className="w-full bg-slate-800 text-white font-black py-5 rounded-[2rem] text-xs tracking-widest hover:bg-slate-700 transition-all uppercase"
                         >
                           Cancelar
                         </button>
                      </div>
                   </div>
                </div>
              )}
              <div style={editingPlayer ? { backgroundColor: '#1d4ed8' } : { backgroundColor: data.primaryColor }} className="p-8 flex justify-between items-center text-white transition-colors">
                 <h3 style={!editingPlayer ? { color: getContrastColor(data.primaryColor) } : {}} className="text-2xl font-black uppercase tracking-tighter">{editingPlayer ? 'Editar Atleta' : 'Novo Atleta'}</h3>
                 <button onClick={() => { setIsAddPlayerModalOpen(false); setEditingPlayer(null); }} className="bg-white/20 p-2 rounded-xl hover:bg-white/30"><Icons.Plus /></button>
              </div>
              <form onSubmit={handleSavePlayer} className="p-8 overflow-y-auto space-y-6 flex-grow custom-scrollbar">
                 <div className="flex flex-col items-center gap-4 py-4">
                    <div className="relative group">
                       <div className="w-32 h-32 rounded-3xl overflow-hidden bg-slate-100 dark:bg-slate-800 border-4 border-slate-200 dark:border-slate-800 shadow-xl relative">
                          {modalPhoto ? (
                            <img src={modalPhoto} className="w-full h-full object-cover" alt="Atleta" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-300 scale-125">
                              <Icons.User />
                            </div>
                          )}
                       </div>
                       <button type="button" onClick={() => setShowModalPhotoMenu(true)} style={{ backgroundColor: data.primaryColor, color: getContrastColor(data.primaryColor) }} className="absolute -bottom-2 -right-2 p-2 rounded-xl shadow-lg border-2 border-white dark:border-slate-900 transform transition-transform hover:scale-110"><Icons.Camera /></button>
                    </div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Foto do Atleta</p>
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Nome Completo</label>
                       <input required name="name" type="text" defaultValue={editingPlayer?.name} placeholder="Ex: Pelé Silva" className="w-full p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-900 dark:text-white outline-none focus:border-emerald-500" />
                    </div>
                    <div className="space-y-1">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Apelido (Opcional)</label>
                       <input name="nickname" type="text" defaultValue={editingPlayer?.nickname} placeholder="Ex: Pelézinho" className="w-full p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-900 dark:text-white outline-none focus:border-emerald-500" />
                    </div>
                    <div className="space-y-1">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Número da Camisa</label>
                       <input required name="number" type="number" defaultValue={editingPlayer?.number} placeholder="10" className="w-full p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-900 dark:text-white outline-none focus:border-emerald-500" />
                    </div>
                    <div className="space-y-1">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Posição</label>
                       <select name="position" defaultValue={editingPlayer?.position || ''} className="w-full p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-900 dark:text-white outline-none focus:border-emerald-500">
                          <option value="">Escolher Posição</option>
                          <option value="Goleiro">Goleiro</option>
                          <option value="Fixo">Fixo</option>
                          <option value="Ala">Ala</option>
                          <option value="Pivô">Pivô</option>
                          <option value="Zagueiro">Zagueiro</option>
                          <option value="Lateral">Lateral</option>
                          <option value="Volante">Volante</option>
                          <option value="Meia">Meia</option>
                          <option value="Atacante">Atacante</option>
                       </select>
                    </div>
                    <div className="space-y-1 md:col-span-2">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Contribuição (R$)</label>
                       <input required name="contribution" type="number" step="0.01" defaultValue={editingPlayer?.contribution} placeholder="50.00" className="w-full p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-950 dark:text-white outline-none focus:border-emerald-500" />
                    </div>
                 </div>
                 <div className="grid grid-cols-2 md:grid-cols-4 gap-4 border-t-2 border-slate-50 dark:border-slate-800 pt-6">
                    <div className="space-y-1">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Gols</label>
                       <input name="goals" type="number" defaultValue={editingPlayer?.goals || 0} className="w-full p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800 font-black text-emerald-600 outline-none focus:border-emerald-500" />
                    </div>
                    <div className="space-y-1">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Amarelos</label>
                       <input name="yellowCards" type="number" defaultValue={editingPlayer?.yellowCards || 0} className="w-full p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800 font-black text-yellow-500 outline-none focus:border-emerald-500" />
                    </div>
                    <div className="space-y-1">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Vermelhos</label>
                       <input name="redCards" type="number" defaultValue={editingPlayer?.redCards || 0} className="w-full p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800 font-black text-red-500 outline-none focus:border-emerald-500" />
                    </div>
                    <div className="space-y-1">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2 flex items-center gap-1">Linha Destaque <Icons.Star filled /></label>
                       <input name="lineHighlights" type="number" defaultValue={editingPlayer?.lineHighlights || 0} className="w-full p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800 font-black text-yellow-500 outline-none focus:border-emerald-500" />
                    </div>
                 </div>
                 <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800">
                    <input name="isHighlight" type="checkbox" id="isHighlight" defaultChecked={editingPlayer?.isHighlight} className="w-6 h-6 rounded-lg" style={{ accentColor: data.primaryColor }} />
                    <label htmlFor="isHighlight" className="font-black text-slate-950 dark:text-white text-sm uppercase tracking-tight cursor-pointer">Marcar como Jogador Destaque ⭐</label>
                 </div>
                 <div className="pt-6 flex gap-4">
                    {editingPlayer && (
                      <button 
                        type="button" 
                        onClick={() => { setShowDeleteConfirm(true); }} 
                        className="bg-red-600 text-white font-black py-6 px-8 rounded-[2rem] text-xl shadow-xl hover:bg-red-700 transition-all uppercase" 
                        title="Excluir Jogador"
                      >
                        <Icons.Trash />
                      </button>
                    )}
                    <button 
                      type="submit" 
                      style={editingPlayer ? { backgroundColor: '#1d4ed8', color: '#ffffff' } : { backgroundColor: data.primaryColor, color: getContrastColor(data.primaryColor) }}
                      className="flex-grow font-black py-6 rounded-[2rem] text-xl shadow-2xl transition-all uppercase tracking-tighter"
                    >
                      {editingPlayer ? 'Atualizar Dados' : 'Salvar Atleta'}
                    </button>
                 </div>
              </form>
           </div>
        </div>
      )}

      {tempArenaPhoto && (
        <ImageEditor 
          src={tempArenaPhoto}
          onConfirm={(base64) => { 
            setData({ ...data, arenaPhoto: base64 }); 
            setTempArenaPhoto(null); 
          }}
          onCancel={() => setTempArenaPhoto(null)}
        />
      )}

      {(isTransactionModalOpen || editingTransaction) && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
           <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-[3rem] shadow-2xl border-8 border-slate-100 dark:border-slate-800 overflow-hidden">
              <div style={editingTransaction?.type === 'EXPENSE' ? { backgroundColor: '#b91c1c' } : { backgroundColor: data.primaryColor }} className="p-8 flex justify-between items-center text-white transition-colors">
                 <h3 style={editingTransaction?.type !== 'EXPENSE' ? { color: getContrastColor(data.primaryColor) } : {}} className="text-2xl font-black uppercase tracking-tighter">{editingTransaction ? 'Editar Lançamento' : 'Novo Lançamento'}</h3>
                 <button onClick={() => { setIsTransactionModalOpen(false); setEditingTransaction(null); }} className="bg-white/20 p-2 rounded-xl hover:bg-white/30"><Icons.Plus /></button>
              </div>
              <form onSubmit={handleSaveTransaction} className="p-8 space-y-6">
                 <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Descrição</label>
                    <input required name="description" type="text" defaultValue={editingTransaction?.description} placeholder="Ex: Aluguel de campo" className="w-full p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-950 dark:text-white outline-none focus:border-emerald-500" />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Valor (R$)</label>
                       <input required name="amount" type="number" step="0.01" defaultValue={editingTransaction?.amount} placeholder="100.00" className="w-full p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-950 dark:text-white outline-none focus:border-emerald-500" />
                    </div>
                    <div className="space-y-1">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Data</label>
                       <input required name="date" type="date" defaultValue={editingTransaction?.date || new Date().toISOString().split('T')[0]} className="w-full p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-950 dark:text-white outline-none focus:border-emerald-500" />
                    </div>
                 </div>
                 <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Tipo de Movimentação</label>
                    <select name="type" defaultValue={editingTransaction?.type || 'INCOME'} className="w-full p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800 font-black text-slate-950 dark:text-white outline-none focus:border-emerald-500">
                       <option value="INCOME">Entrada (+)</option>
                       <option value="EXPENSE">Saída (-)</option>
                    </select>
                 </div>
                 <button type="submit" style={{ backgroundColor: data.primaryColor, color: getContrastColor(data.primaryColor) }} className="w-full font-black py-6 rounded-[2rem] text-xl shadow-2xl hover:opacity-90 transition-all uppercase tracking-tighter">Confirmar Lançamento</button>
              </form>
           </div>
        </div>
      )}

      {showTransactionDeleteConfirm && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-xl z-[400] flex items-center justify-center p-8 animate-in zoom-in duration-300">
           <div className="text-center space-y-8 max-w-sm">
              <div className="w-24 h-24 bg-red-600 text-white rounded-[2rem] mx-auto flex items-center justify-center shadow-2xl shadow-red-500/30 scale-125 mb-10">
                 <Icons.Trash />
              </div>
              <div>
                <h4 className="text-3xl font-black text-white uppercase tracking-tighter">Excluir Movimentação?</h4>
                <p className="text-slate-400 font-bold mt-2 leading-relaxed">Este lançamento será removido do caixa permanentemente.</p>
              </div>
              <div className="flex flex-col gap-3">
                 <button 
                   onClick={confirmDeleteTransaction}
                   className="w-full bg-red-600 text-white font-black py-6 rounded-[2rem] text-xl shadow-xl hover:bg-red-700 transition-all uppercase"
                 >
                   Sim, Remover
                 </button>
                 <button 
                   onClick={() => setShowTransactionDeleteConfirm(null)}
                   className="w-full bg-slate-800 text-white font-black py-5 rounded-[2rem] text-xs tracking-widest hover:bg-slate-700 transition-all uppercase"
                 >
                   Cancelar
                 </button>
              </div>
           </div>
        </div>
      )}

      {(showModalPhotoMenu || showArenaPhotoMenu) && (
         <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-[200] flex items-end md:items-center justify-center p-6 animate-in fade-in duration-300">
           <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-[2.5rem] overflow-hidden shadow-2xl animate-in slide-in-from-bottom-10">
             <div className="p-8 border-b-2 border-slate-100 dark:border-slate-800">
               <h4 className="text-xl font-black text-slate-950 dark:text-white text-center uppercase tracking-tighter">Alterar Foto</h4>
             </div>
             <div className="p-4 space-y-3">
               <button onClick={() => (showArenaPhotoMenu ? arenaCameraRef : modalCameraRef).current?.click()} className="w-full flex items-center gap-4 p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800 hover:border-emerald-500 transition-all text-left">
                 <div style={{ backgroundColor: `${data.primaryColor}20`, color: data.primaryColor }} className="p-3 rounded-xl"><Icons.Camera /></div>
                 <div><p className="font-black text-slate-950 dark:text-white">Tirar Foto Agora</p><p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Usar a câmera</p></div>
               </button>
               <button onClick={() => (showArenaPhotoMenu ? arenaGalleryRef : modalGalleryRef).current?.click()} className="w-full flex items-center gap-4 p-5 bg-slate-50 dark:bg-slate-950 rounded-2xl border-2 border-slate-100 dark:border-slate-800 hover:border-emerald-500 transition-all text-left">
                 <div className="p-3 bg-blue-100 dark:bg-blue-900/40 text-blue-600 rounded-xl"><Icons.Gallery /></div>
                 <div><p className="font-black text-slate-950 dark:text-white">Galeria de Fotos</p><p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Escolher arquivo</p></div>
               </button>
               <button onClick={() => { setShowModalPhotoMenu(false); setShowArenaPhotoMenu(false); }} className="w-full p-5 text-slate-400 font-black uppercase text-xs tracking-[0.2em] hover:text-slate-600 transition-all">Cancelar</button>
             </div>
             <input ref={modalCameraRef} type="file" accept="image/*" capture="user" className="hidden" onChange={handleModalPhotoSelection} />
             <input ref={modalGalleryRef} type="file" accept="image/*" className="hidden" onChange={handleModalPhotoSelection} />
             <input ref={arenaCameraRef} type="file" accept="image/*" capture="user" className="hidden" onChange={handleArenaPhotoSelection} />
             <input ref={arenaGalleryRef} type="file" accept="image/*" className="hidden" onChange={handleArenaPhotoSelection} />
           </div>
         </div>
      )}

      {/* MENU INFERIOR */}
      <nav className="fixed bottom-0 left-0 w-full bg-white dark:bg-slate-900 border-t-2 border-slate-100 dark:border-slate-800 h-20 z-50 flex px-2 shadow-[0_-8px_30px_rgb(0,0,0,0.08)]">
        <NavItem tab="profile" icon={<Icons.User />} label="Perfil" />
        <NavItem tab="players" icon={<Icons.Users />} label="Jogadores" />
        <NavItem tab="stats" icon={<Icons.Chart />} label="Estatísticas" />
        <NavItem tab="financial" icon={<Icons.Dollar />} label="Financeiro" />
        <NavItem tab="arena" icon={<Icons.MapPin />} label="Arena" />
        <NavItem tab="settings" icon={<Icons.Settings />} label="Config" />
      </nav>
    </div>
  );
};

export default App;
