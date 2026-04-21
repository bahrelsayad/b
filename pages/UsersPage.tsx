import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Search, UserPlus } from 'lucide-react';
import { useUsers } from '@/hooks/admin/useUsers';
import UsersTable from '@/components/admin/UsersTable';
import ChangeRoleDialog from '@/components/admin/ChangeRoleDialog';
import type { UserProfile, AppRole } from '@/types/auth';
import { ROLE_LABELS } from '@/types/auth';

// ==================== صفحة إدارة المستخدمين ====================
// تعرض قائمة المستخدمين مع بحث وفلترة + إدارة الأدوار

export default function UsersPage() {
  const { users, loading, searchQuery, setSearchQuery, roleFilter, setRoleFilter, changeRole } = useUsers();
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [showRoleDialog, setShowRoleDialog] = useState(false);

  const handleRoleChange = (user: UserProfile) => {
    setSelectedUser(user);
    setShowRoleDialog(true);
  };

  const handleConfirmRole = async (userId: string, newRole: AppRole): Promise<boolean> => {
    return changeRole(userId, newRole);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold flex items-center gap-2">
          👥 إدارة المستخدمين
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          عرض وإدارة أدوار المستخدمين في النظام
        </p>
      </div>

      {/* شريط البحث والفلترة */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="بحث بالاسم أو البريد..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pr-9"
          />
        </div>
        <div className="flex gap-1 flex-wrap">
          <Button
            variant={roleFilter === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setRoleFilter('all')}
          >
            الكل
          </Button>
          {(['admin', 'manager', 'cashier', 'customer'] as AppRole[]).map(r => (
            <Button
              key={r}
              variant={roleFilter === r ? 'default' : 'outline'}
              size="sm"
              onClick={() => setRoleFilter(r)}
            >
              {ROLE_LABELS[r]}
            </Button>
          ))}
        </div>
      </div>

      {/* جدول المستخدمين */}
      <UsersTable
        users={users}
        loading={loading}
        onChangeRole={handleRoleChange}
      />

      {searchQuery && (
        <p className="text-xs text-slate-400">
          نتائج البحث: {users.length} مستخدم
        </p>
      )}

      {/* حوار تغيير الدور */}
      {selectedUser && (
        <ChangeRoleDialog
          user={selectedUser}
          open={showRoleDialog}
          onOpenChange={setShowRoleDialog}
          onConfirm={handleConfirmRole}
        />
      )}
    </div>
  );
}
