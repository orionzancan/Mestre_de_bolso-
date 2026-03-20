'use client';

import { useState, useEffect, Suspense, use } from 'react';
import { collection, doc, getDoc, addDoc, getDocs, query } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import { getGeminiClient } from '@/lib/gemini';
import { Save, Wand2, ArrowLeft, Loader2 } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';

export default function EditorPageWrapper({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div className="flex h-full items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-stone-500" /></div>}>
      <EditorPage params={params} />
    </Suspense>
  );
}

function EditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: storyId } = use(params);
  const searchParams = useSearchParams();
  const msgId = searchParams.get('msgId');
  const router = useRouter();

  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    const loadMessage = async () => {
      if (!msgId) {
        setLoading(false);
        return;
      }
      try {
        const docRef = doc(db, `stories/${storyId}/chatMessages`, msgId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setContent(docSnap.data().content);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `stories/${storyId}/chatMessages`);
      } finally {
        setLoading(false);
      }
    };
    loadMessage();
  }, [storyId, msgId]);

  const handleSave = async () => {
    if (!content.trim()) return;
    try {
      const q = query(collection(db, `stories/${storyId}/chapters`));
      const snapshot = await getDocs(q);
      const order = snapshot.size + 1;

      await addDoc(collection(db, `stories/${storyId}/chapters`), {
        storyId,
        title: `Capítulo ${order}`,
        content,
        order,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });

      alert('Capítulo salvo na Biblioteca!');
      router.push(`/story/${storyId}/book`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `stories/${storyId}/chapters`);
    }
  };

  const handleAIAction = async (action: 'expand' | 'tone' | 'retcon') => {
    if (!content.trim()) return;
    setAiLoading(true);

    let prompt = '';
    if (action === 'expand') {
      prompt = `Expanda o seguinte texto, adicionando mais detalhes sobre o cenário, emoções e ações dos personagens. Mantenha o estilo literário.\n\nTexto original:\n${content}`;
    } else if (action === 'tone') {
      prompt = `Reescreva o seguinte texto para deixá-lo com um tom mais dramático, tenso e emocionante. Melhore os diálogos e as descrições.\n\nTexto original:\n${content}`;
    } else if (action === 'retcon') {
      const instruction = window.prompt('O que você quer mudar nesta cena? (Ex: Faça os inimigos fugirem no meio da luta)');
      if (!instruction) {
        setAiLoading(false);
        return;
      }
      prompt = `Reescreva o seguinte texto aplicando a seguinte alteração (retcon): "${instruction}". Adapte a narrativa para que a mudança faça sentido.\n\nTexto original:\n${content}`;
    }

    try {
      const gemini = getGeminiClient();
      const response = await gemini.models.generateContent({
        model: 'gemini-3.1-pro-preview',
        contents: prompt,
        config: { temperature: 0.7 }
      });
      setContent(response.text);
    } catch (error: any) {
      console.error("Error generating content", error);
      alert(error.message || "Erro ao gerar texto.");
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center bg-[#f5f5f0]">
        <Loader2 className="h-8 w-8 animate-spin text-stone-500" />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-[#f5f5f0]">
      <div className="flex items-center justify-between border-b border-stone-200 bg-white p-6 shadow-sm">
        <div className="flex items-center space-x-4">
          <button onClick={() => router.back()} className="rounded-full p-2 text-stone-500 hover:bg-stone-100">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div>
            <h1 className="text-2xl font-bold font-serif text-stone-900">A Mesa de Edição</h1>
            <p className="text-sm text-stone-500 font-sans">Ajuste o texto antes de transformá-lo em um capítulo finalizado.</p>
          </div>
        </div>
        <button
          onClick={handleSave}
          className="flex items-center space-x-2 rounded-full bg-[#5A5A40] px-6 py-2 text-white transition-colors hover:bg-[#4a4a35]"
        >
          <Save className="h-5 w-5" />
          <span className="font-medium">Salvar Alterações</span>
        </button>
      </div>

      <div className="flex items-center justify-center space-x-4 border-b border-stone-200 bg-stone-50 p-3">
        <span className="text-sm font-medium text-stone-500 flex items-center"><Wand2 className="h-4 w-4 mr-2" /> Ações Rápidas de IA:</span>
        <button
          onClick={() => handleAIAction('expand')}
          disabled={aiLoading}
          className="rounded-full bg-white px-4 py-1.5 text-sm font-medium text-stone-700 shadow-sm border border-stone-200 hover:bg-stone-100 disabled:opacity-50"
        >
          Expandir Cenário
        </button>
        <button
          onClick={() => handleAIAction('tone')}
          disabled={aiLoading}
          className="rounded-full bg-white px-4 py-1.5 text-sm font-medium text-stone-700 shadow-sm border border-stone-200 hover:bg-stone-100 disabled:opacity-50"
        >
          Mais Dramático
        </button>
        <button
          onClick={() => handleAIAction('retcon')}
          disabled={aiLoading}
          className="rounded-full bg-white px-4 py-1.5 text-sm font-medium text-stone-700 shadow-sm border border-stone-200 hover:bg-stone-100 disabled:opacity-50"
        >
          Retcon (Alterar Cena)
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-8">
        <div className="mx-auto max-w-4xl h-full relative">
          {aiLoading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/50 backdrop-blur-sm rounded-2xl">
              <div className="flex flex-col items-center space-y-4 bg-white p-6 rounded-2xl shadow-xl">
                <Loader2 className="h-8 w-8 animate-spin text-[#5A5A40]" />
                <p className="font-serif text-stone-700 font-medium">A IA está reescrevendo...</p>
              </div>
            </div>
          )}
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="h-full w-full resize-none rounded-2xl border-none bg-white p-12 font-serif text-lg leading-relaxed text-stone-800 shadow-md focus:outline-none focus:ring-2 focus:ring-[#5A5A40]"
            placeholder="Comece a escrever ou editar seu capítulo aqui..."
          />
        </div>
      </div>
    </div>
  );
}
