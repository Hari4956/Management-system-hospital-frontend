import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Plus, Tags } from 'lucide-react';
import medicineService from '../services/medicineService';
import { showToast } from '@/utils/toastUtility';
import { errorText } from '@/features/patients/utils/listHelpers';

export const CategoryManagerModal = ({ isOpen, onClose, categories = [], onCategoryAdded }) => {
  const [newCatName, setNewCatName] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCatName.trim() || isLoading) return;

    setIsLoading(true);
    try {
      const response = await medicineService.createCategory({ name: newCatName.trim() });
      if (response?.success) {
        showToast.success(`Category "${newCatName.trim()}" added`);
        onCategoryAdded(newCatName.trim());
        setNewCatName('');
      } else {
        showToast.error(response?.message || 'Failed to add category');
      }
    } catch (error) {
      showToast.error(errorText(error, 'Failed to add category'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      icon={Tags}
      isOpen={isOpen}
      onClose={onClose}
      title="Medicine Category Management"
      subtitle="Manage and add custom pharmaceutical categories"
      maxWidth="max-w-md"
      confirmDiscard={false}
      footer={
        <Button size="sm" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="space-y-4 text-xs">
        {/* Add Category Form */}
        <form onSubmit={handleAddCategory} className="flex items-center gap-2">
          <div className="flex-1">
            <Input
              placeholder="Enter new category name (e.g. Oncology)..."
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
            />
          </div>
          <Button size="sm" type="submit" isLoading={isLoading} leftIcon={Plus}>
            Add
          </Button>
        </form>

        {/* Existing Categories List */}
        <div className="space-y-1.5">
          <h4 className="font-bold text-slate-700 dark:text-slate-300 uppercase text-[10px] tracking-wider">
            Configured Categories ({categories.length})
          </h4>

          <div className="max-h-60 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900 p-1">
            {categories.map((cat, idx) => (
              <div key={idx} className="p-2 flex items-center justify-between text-slate-800 dark:text-slate-200">
                <span className="font-semibold">{cat}</span>
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded-full">
                  Active
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default CategoryManagerModal;
