'use client';

import { useState, useEffect, use } from 'react';
import { collection, query, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import { Plus, Users, MapPin, ScrollText, X, Edit2, Trash2 } from 'lucide-react';

export default function VaultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: storyId } = use(params);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'character' | 'location' | 'rule'>('character');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [details, setDetails] = useState('');

  useEffect(() => {
    const q = query(collection(db, `stories/${storyId}/vaultItems`));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setItems(data);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, `stories/${storyId}/vaultItems`);
    });

    return () => unsubscribe();
  }, [storyId]);

  const filteredItems = items.filter(item => item.type === activeTab);

  const handleSave = async () => {
    if (!name.trim()) return;

    try {
      const itemData = {
        storyId,
        type: activeTab,
        name,
        description,
        details,
        updatedAt: new Date().toISOString()
      };

      if (editingItem) {
        await updateDoc(doc(db, `stories/${storyId}/vaultItems`, editingItem.id), itemData);
      } else {
        await addDoc(collection(db, `stories/${storyId}/vaultItems`), {
          ...itemData,
          createdAt: new Date().toISOString()
        });
      }
      closeModal();
    } catch (error) {
      handleFirestoreError(error, editingItem ? OperationType.UPDATE : OperationType.CREATE, `stories/${storyId}/vaultItems`);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este item?')) return;
    try {
      await deleteDoc(doc(db, `stories/${storyId}/vaultItems`, id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `stories/${storyId}/vaultItems`);
    }
  };

  const openModal = (item?: any) => {
    if (item) {
      setEditingItem(item);
      setName(item.name);
      setDescription(item.description);
      setDetails(item.details);
    } else {
      setEditingItem(null);
      setName('');
      setDescription('');
      setDetails('');
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
    setName('');
    setDescription('');
    setDetails('');
  };

  const tabs = [
    { id: 'character', label: 'Personagens', icon: Users },
    { id: 'location', label: 'Locais', icon: MapPin },
    { id: 'rule', label: 'Regras do Universo', icon: ScrollText },
  ];

  return (
    <div className="flex h-full flex-col p-8">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-3xl font-bold font-serif">O Cofre do Mundo</h1>
        <button
          onClick={() => openModal()}
          className="flex items-center space-x-2 rounded-full bg-[#5A5A40] px-6 py-2 text-white transition-colors hover:bg-[#4a4a35]"
        >
          <Plus className="h-5 w-5" />
          <span>Adicionar {activeTab === 'character' ? 'Personagem' : activeTab === 'location' ? 'Local' : 'Regra'}</span>
        </button>
      </div>

      <div className="mb-8 flex space-x-4 border-b border-stone-200 pb-4">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center space-x-2 rounded-full px-4 py-2 transition-colors ${
              activeTab === tab.id
                ? 'bg-stone-200 text-stone-900 font-medium'
                : 'text-stone-500 hover:bg-stone-100'
            }`}
          >
            <tab.icon className="h-4 w-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex flex-1 items-center justify-center">
          <p className="text-stone-500">Carregando cofre...</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="rounded-full bg-stone-200 p-6 mb-4">
            {activeTab === 'character' && <Users className="h-12 w-12 text-stone-400" />}
            {activeTab === 'location' && <MapPin className="h-12 w-12 text-stone-400" />}
            {activeTab === 'rule' && <ScrollText className="h-12 w-12 text-stone-400" />}
          </div>
          <h3 className="text-xl font-bold text-stone-700">Nenhum item encontrado</h3>
          <p className="mt-2 text-stone-500 max-w-md">
            Adicione elementos ao seu cofre para que a inteligência artificial possa consultá-los ao escrever sua história.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map(item => (
            <div key={item.id} className="group relative flex flex-col rounded-2xl bg-white p-6 shadow-sm transition-all hover:shadow-md border border-stone-100">
              <div className="absolute top-4 right-4 flex space-x-2 opacity-0 transition-opacity group-hover:opacity-100">
                <button onClick={() => openModal(item)} className="rounded-full bg-stone-100 p-2 text-stone-600 hover:bg-stone-200">
                  <Edit2 className="h-4 w-4" />
                </button>
                <button onClick={() => handleDelete(item.id)} className="rounded-full bg-red-50 p-2 text-red-600 hover:bg-red-100">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <h3 className="text-xl font-bold mb-2 pr-16">{item.name}</h3>
              <p className="text-sm text-stone-500 mb-4 line-clamp-2">{item.description}</p>
              <div className="mt-auto pt-4 border-t border-stone-100">
                <p className="text-xs text-stone-400 line-clamp-3 font-sans">{item.details}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-8 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold font-serif">
                {editingItem ? 'Editar' : 'Novo'} {activeTab === 'character' ? 'Personagem' : activeTab === 'location' ? 'Local' : 'Regra'}
              </h2>
              <button onClick={closeModal} className="rounded-full p-2 text-stone-400 hover:bg-stone-100">
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="space-y-4 font-sans">
              <div>
                <label className="mb-1 block text-sm font-medium text-stone-700">Nome</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 p-3 focus:border-[#5A5A40] focus:outline-none focus:ring-1 focus:ring-[#5A5A40]"
                  placeholder="Ex: Yan, Taifun, Caern..."
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-stone-700">Descrição Curta</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 p-3 focus:border-[#5A5A40] focus:outline-none focus:ring-1 focus:ring-[#5A5A40]"
                  placeholder="Ex: O protagonista distraído"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-stone-700">Detalhes para a IA (Poderes, Relacionamentos, Regras)</label>
                <textarea
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  rows={6}
                  className="w-full rounded-xl border border-stone-300 p-3 focus:border-[#5A5A40] focus:outline-none focus:ring-1 focus:ring-[#5A5A40]"
                  placeholder="Descreva tudo que a IA precisa saber sobre este elemento para escrever as cenas corretamente..."
                />
              </div>
            </div>

            <div className="mt-8 flex justify-end space-x-4">
              <button
                onClick={closeModal}
                className="rounded-full px-6 py-2 text-stone-600 hover:bg-stone-100 font-medium"
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                disabled={!name.trim()}
                className="rounded-full bg-[#5A5A40] px-8 py-2 text-white hover:bg-[#4a4a35] disabled:opacity-50 font-medium"
              >
                Salvar no Cofre
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
