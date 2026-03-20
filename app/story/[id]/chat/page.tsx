'use client';

import { useState, useEffect, useRef, use } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, getDocs, deleteDoc, doc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import { getGeminiClient } from '@/lib/gemini';
import { Send, CheckCircle, RefreshCw, Edit3, Loader2, Bot, User } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: storyId } = use(params);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [vaultContext, setVaultContext] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const fetchVault = async () => {
      try {
        const q = query(collection(db, `stories/${storyId}/vaultItems`));
        const snapshot = await getDocs(q);
        let context = 'CONTEXTO DO MUNDO (COFRE):\n\n';
        snapshot.docs.forEach(doc => {
          const data = doc.data();
          context += `[${data.type.toUpperCase()}] ${data.name}: ${data.description}\nDetalhes: ${data.details}\n\n`;
        });
        setVaultContext(context);
      } catch (error) {
        console.error("Error fetching vault", error);
      }
    };
    fetchVault();

    const q = query(collection(db, `stories/${storyId}/chatMessages`), orderBy('createdAt', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMessages(data);
      scrollToBottom();
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `stories/${storyId}/chatMessages`);
    });

    return () => unsubscribe();
  }, [storyId]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleSend = async (text: string = input, isRewrite: boolean = false) => {
    if (!text.trim()) return;
    
    const userText = text;
    if (!isRewrite) {
      setInput('');
      try {
        await addDoc(collection(db, `stories/${storyId}/chatMessages`), {
          storyId,
          role: 'user',
          content: userText,
          createdAt: new Date().toISOString()
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `stories/${storyId}/chatMessages`);
        return;
      }
    }

    setLoading(true);

    try {
      const gemini = getGeminiClient();
      
      const systemInstruction = `Você é um coautor e Mestre de RPG de bolso. Seu objetivo é transformar as instruções curtas (beats) do usuário em uma narrativa literária rica, imersiva e bem escrita para um capítulo de livro.
      
      Regras:
      1. Escreva em formato de prosa literária (descrições, diálogos, emoções, tensão).
      2. Mantenha a coerência com o universo criado.
      3. Não adicione notas do autor, apenas a história.
      
      ${vaultContext}`;

      const history = messages.map(m => `[${m.role.toUpperCase()}]: ${m.content}`).join('\n\n');
      const prompt = `Histórico recente da história:\n${history}\n\nInstrução para o próximo trecho/capítulo:\n${userText}`;

      const response = await gemini.models.generateContent({
        model: 'gemini-3.1-pro-preview',
        contents: prompt,
        config: {
          systemInstruction,
          temperature: 0.7,
        }
      });

      const aiText = response.text;

      await addDoc(collection(db, `stories/${storyId}/chatMessages`), {
        storyId,
        role: 'model',
        content: aiText,
        createdAt: new Date().toISOString()
      });

    } catch (error: any) {
      console.error("Error generating content", error);
      alert(error.message || "Erro ao gerar texto. Verifique sua chave de API nas configurações.");
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  };

  const handleApprove = async (message: any) => {
    try {
      const q = query(collection(db, `stories/${storyId}/chapters`));
      const snapshot = await getDocs(q);
      const order = snapshot.size + 1;

      await addDoc(collection(db, `stories/${storyId}/chapters`), {
        storyId,
        title: `Capítulo ${order}`,
        content: message.content,
        order,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });

      alert('Capítulo adicionado ao Livro com sucesso!');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `stories/${storyId}/chapters`);
    }
  };

  const handleRewrite = async (message: any) => {
    const index = messages.findIndex(m => m.id === message.id);
    let lastUserMsg = '';
    for (let i = index - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        lastUserMsg = messages[i].content;
        break;
      }
    }

    if (lastUserMsg) {
      try {
        await deleteDoc(doc(db, `stories/${storyId}/chatMessages`, message.id));
        handleSend(lastUserMsg, true);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `stories/${storyId}/chatMessages`);
      }
    }
  };

  const handleEdit = (message: any) => {
    router.push(`/story/${storyId}/editor?msgId=${message.id}`);
  };

  return (
    <div className="flex h-full flex-col bg-[#f5f5f0]">
      <div className="border-b border-stone-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold font-serif text-stone-900">A Oficina</h1>
        <p className="text-sm text-stone-500 font-sans">Dite os eventos e deixe a IA escrever a narrativa.</p>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6 font-sans">
        {messages.length === 0 && !loading && (
          <div className="flex h-full flex-col items-center justify-center text-center text-stone-500">
            <Bot className="h-16 w-16 mb-4 text-stone-300" />
            <p className="max-w-md">
              O chat está vazio. Comece descrevendo o que deve acontecer no primeiro capítulo. A IA usará o Cofre do Mundo para criar a cena.
            </p>
          </div>
        )}

        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex max-w-3xl flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div className={`flex items-center space-x-2 mb-1 ${msg.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''}`}>
                <div className={`flex h-8 w-8 items-center justify-center rounded-full ${msg.role === 'user' ? 'bg-stone-800 text-white' : 'bg-[#5A5A40] text-white'}`}>
                  {msg.role === 'user' ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                </div>
                <span className="text-xs text-stone-500 font-medium">
                  {msg.role === 'user' ? 'Você (Autor)' : 'IA (Coautor)'}
                </span>
              </div>
              
              <div className={`rounded-2xl p-5 shadow-sm ${
                msg.role === 'user' 
                  ? 'bg-stone-800 text-white rounded-tr-none' 
                  : 'bg-white text-stone-800 rounded-tl-none border border-stone-200'
              }`}>
                <div className="whitespace-pre-wrap leading-relaxed font-serif text-lg">
                  {msg.content}
                </div>
              </div>

              {msg.role === 'model' && (
                <div className="mt-2 flex flex-wrap gap-2">
                  <button 
                    onClick={() => handleApprove(msg)}
                    className="flex items-center space-x-1 rounded-full bg-green-50 px-3 py-1.5 text-xs font-medium text-green-700 hover:bg-green-100 transition-colors border border-green-200"
                  >
                    <CheckCircle className="h-3.5 w-3.5" />
                    <span>Aprovar para o Livro</span>
                  </button>
                  <button 
                    onClick={() => handleRewrite(msg)}
                    className="flex items-center space-x-1 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 transition-colors border border-blue-200"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Reescrever</span>
                  </button>
                  <button 
                    onClick={() => handleEdit(msg)}
                    className="flex items-center space-x-1 rounded-full bg-stone-100 px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-200 transition-colors border border-stone-200"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Editar Manualmente</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        
        {loading && (
          <div className="flex justify-start">
            <div className="flex items-center space-x-3 rounded-2xl rounded-tl-none bg-white p-5 shadow-sm border border-stone-200">
              <Loader2 className="h-5 w-5 animate-spin text-[#5A5A40]" />
              <span className="text-stone-500 font-serif italic">A IA está escrevendo...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="border-t border-stone-200 bg-white p-4">
        <div className="mx-auto flex max-w-4xl items-end space-x-4">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="O que acontece neste capítulo? (Ex: Lara rastreia um caern corrompido...)"
            className="max-h-32 min-h-[60px] flex-1 resize-none rounded-2xl border border-stone-300 bg-stone-50 p-4 font-sans focus:border-[#5A5A40] focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#5A5A40]"
            disabled={loading}
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || loading}
            className="flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-full bg-[#5A5A40] text-white transition-colors hover:bg-[#4a4a35] disabled:opacity-50"
          >
            <Send className="h-6 w-6" />
          </button>
        </div>
      </div>
    </div>
  );
}
