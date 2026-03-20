'use client';

import { useState, useEffect, use } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import { BookOpen, Download, Settings2, ChevronLeft, ChevronRight, Menu, X } from 'lucide-react';
import jsPDF from 'jspdf';

export default function BookPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: storyId } = use(params);
  const [chapters, setChapters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeChapter, setActiveChapter] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'sepia' | 'dark'>('light');
  const [fontSize, setFontSize] = useState<'sm' | 'base' | 'lg' | 'xl'>('base');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const q = query(collection(db, `stories/${storyId}/chapters`), orderBy('order', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setChapters(data);
      if (data.length > 0 && !activeChapter) {
        setActiveChapter(data[0].id);
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `stories/${storyId}/chapters`);
    });

    return () => unsubscribe();
  }, [storyId, activeChapter]);

  const handleExportPDF = () => {
    if (chapters.length === 0) return;
    
    const doc = new jsPDF();
    let y = 20;
    
    doc.setFont('times', 'bold');
    doc.setFontSize(24);
    doc.text('O Livro', 105, y, { align: 'center' });
    y += 20;

    chapters.forEach((chapter, index) => {
      if (index > 0) {
        doc.addPage();
        y = 20;
      }
      
      doc.setFont('times', 'bold');
      doc.setFontSize(18);
      doc.text(chapter.title, 20, y);
      y += 15;
      
      doc.setFont('times', 'normal');
      doc.setFontSize(12);
      
      const lines = doc.splitTextToSize(chapter.content, 170);
      
      lines.forEach((line: string) => {
        if (y > 280) {
          doc.addPage();
          y = 20;
        }
        doc.text(line, 20, y);
        y += 7;
      });
    });

    doc.save('meu-livro.pdf');
  };

  const currentChapterIndex = chapters.findIndex(c => c.id === activeChapter);
  const currentChapter = chapters[currentChapterIndex];

  const themeClasses = {
    light: 'bg-white text-stone-900',
    sepia: 'bg-[#f4ecd8] text-[#5c4b37]',
    dark: 'bg-stone-900 text-stone-300'
  };

  const fontSizeClasses = {
    sm: 'text-base',
    base: 'text-lg',
    lg: 'text-xl',
    xl: 'text-2xl'
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center bg-[#f5f5f0]">
        <p className="text-stone-500">Carregando livro...</p>
      </div>
    );
  }

  return (
    <div className="flex h-full bg-[#f5f5f0]">
      {/* Sidebar */}
      <div className={`flex flex-col border-r border-stone-200 bg-white transition-all duration-300 ${sidebarOpen ? 'w-64' : 'w-0 overflow-hidden border-none'}`}>
        <div className="flex items-center justify-between border-b border-stone-200 p-4">
          <h2 className="font-bold font-serif flex items-center"><BookOpen className="h-4 w-4 mr-2" /> Índice</h2>
          <button onClick={() => setSidebarOpen(false)} className="rounded-full p-1 text-stone-400 hover:bg-stone-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {chapters.length === 0 ? (
            <p className="p-4 text-sm text-stone-500 text-center">Nenhum capítulo ainda.</p>
          ) : (
            chapters.map((chapter) => (
              <button
                key={chapter.id}
                onClick={() => setActiveChapter(chapter.id)}
                className={`w-full text-left px-4 py-3 rounded-lg text-sm transition-colors ${
                  activeChapter === chapter.id
                    ? 'bg-stone-100 font-medium text-stone-900'
                    : 'text-stone-600 hover:bg-stone-50'
                }`}
              >
                {chapter.title}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Topbar */}
        <div className="flex items-center justify-between border-b border-stone-200 bg-white px-6 py-4 shadow-sm">
          <div className="flex items-center space-x-4">
            {!sidebarOpen && (
              <button onClick={() => setSidebarOpen(true)} className="rounded-full p-2 text-stone-500 hover:bg-stone-100">
                <Menu className="h-5 w-5" />
              </button>
            )}
            <h1 className="text-xl font-bold font-serif text-stone-900">Modo Leitura</h1>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 rounded-full bg-stone-100 p-1">
              <button onClick={() => setTheme('light')} className={`rounded-full px-3 py-1 text-xs font-medium ${theme === 'light' ? 'bg-white shadow-sm' : 'text-stone-500'}`}>Claro</button>
              <button onClick={() => setTheme('sepia')} className={`rounded-full px-3 py-1 text-xs font-medium ${theme === 'sepia' ? 'bg-[#f4ecd8] shadow-sm text-[#5c4b37]' : 'text-stone-500'}`}>Sépia</button>
              <button onClick={() => setTheme('dark')} className={`rounded-full px-3 py-1 text-xs font-medium ${theme === 'dark' ? 'bg-stone-800 shadow-sm text-stone-200' : 'text-stone-500'}`}>Escuro</button>
            </div>
            
            <div className="flex items-center space-x-2 rounded-full bg-stone-100 p-1">
              <button onClick={() => setFontSize('sm')} className={`rounded-full px-2 py-1 text-xs font-medium ${fontSize === 'sm' ? 'bg-white shadow-sm' : 'text-stone-500'}`}>A</button>
              <button onClick={() => setFontSize('base')} className={`rounded-full px-2 py-1 text-sm font-medium ${fontSize === 'base' ? 'bg-white shadow-sm' : 'text-stone-500'}`}>A</button>
              <button onClick={() => setFontSize('lg')} className={`rounded-full px-2 py-1 text-base font-medium ${fontSize === 'lg' ? 'bg-white shadow-sm' : 'text-stone-500'}`}>A</button>
            </div>

            <button
              onClick={handleExportPDF}
              disabled={chapters.length === 0}
              className="flex items-center space-x-2 rounded-full bg-[#5A5A40] px-4 py-2 text-white transition-colors hover:bg-[#4a4a35] disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              <span className="text-sm font-medium">Exportar PDF</span>
            </button>
          </div>
        </div>

        {/* Reader */}
        <div className={`flex-1 overflow-y-auto transition-colors duration-300 ${themeClasses[theme]}`}>
          {chapters.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <BookOpen className="h-16 w-16 mb-4 opacity-20" />
              <h3 className="text-xl font-bold mb-2">Seu livro está vazio</h3>
              <p className="opacity-60 max-w-md">
                Vá para a Oficina de Chat para gerar conteúdo e aprove os textos para adicioná-los aqui.
              </p>
            </div>
          ) : currentChapter ? (
            <div className="mx-auto max-w-3xl px-8 py-16">
              <h2 className="mb-12 text-center font-serif text-4xl font-bold opacity-90">{currentChapter.title}</h2>
              <div className={`font-serif leading-loose whitespace-pre-wrap ${fontSizeClasses[fontSize]} opacity-80`}>
                {currentChapter.content}
              </div>
              
              {/* Navigation */}
              <div className="mt-24 flex items-center justify-between border-t border-current pt-8 opacity-40">
                <button
                  onClick={() => setActiveChapter(chapters[currentChapterIndex - 1]?.id)}
                  disabled={currentChapterIndex === 0}
                  className="flex items-center space-x-2 hover:opacity-100 disabled:opacity-50 transition-opacity"
                >
                  <ChevronLeft className="h-5 w-5" />
                  <span>Capítulo Anterior</span>
                </button>
                <button
                  onClick={() => setActiveChapter(chapters[currentChapterIndex + 1]?.id)}
                  disabled={currentChapterIndex === chapters.length - 1}
                  className="flex items-center space-x-2 hover:opacity-100 disabled:opacity-50 transition-opacity"
                >
                  <span>Próximo Capítulo</span>
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
