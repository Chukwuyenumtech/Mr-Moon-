import { useAuth } from "@/lib/auth";
import { useLocation } from "wouter";
import { useEffect, useState } from "react";
import { 
  useAdminGetStats, 
  useAdminListTransactions, 
  useAdminListUsers,
  useAdminUpdateTransactionStatus,
  getAdminListTransactionsQueryKey,
  getAdminGetStatsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Users, CreditCard, Activity, Clock } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

export default function Admin() {
  const { user, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'transactions'>('overview');

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        setLocation("/login");
      } else if (user.role !== 'admin') {
        setLocation("/dashboard");
      }
    }
  }, [user, authLoading, setLocation]);

  const { data: stats } = useAdminGetStats({ query: { enabled: !!user && user.role === 'admin' }});
  const { data: txData } = useAdminListTransactions({}, { query: { enabled: activeTab === 'transactions' }});
  const { data: usersData } = useAdminListUsers({}, { query: { enabled: activeTab === 'users' }});
  
  const updateStatusMutation = useAdminUpdateTransactionStatus();

  const handleStatusUpdate = (txId: number, newStatus: 'pending' | 'completed' | 'failed') => {
    updateStatusMutation.mutate(
      { id: txId, data: { status: newStatus } },
      {
        onSuccess: () => {
          toast({ title: "Status Updated" });
          queryClient.invalidateQueries({ queryKey: getAdminListTransactionsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getAdminGetStatsQueryKey() });
        },
        onError: (err) => {
          toast({ title: "Update Failed", description: err.data?.error, variant: "destructive" });
        }
      }
    );
  };

  if (authLoading || !user || user.role !== 'admin') return <div className="p-8">Loading...</div>;

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Command Center</h1>
          <p className="text-muted-foreground">System-wide monitoring and administration</p>
        </div>
        <div className="flex gap-2 p-1 bg-white/5 rounded-xl border border-white/10">
          <TabButton active={activeTab === 'overview'} onClick={() => setActiveTab('overview')}>Overview</TabButton>
          <TabButton active={activeTab === 'users'} onClick={() => setActiveTab('users')}>Users</TabButton>
          <TabButton active={activeTab === 'transactions'} onClick={() => setActiveTab('transactions')}>Ledger</TabButton>
        </div>
      </header>

      {activeTab === 'overview' && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={<Users className="text-blue-400" />} title="Total Personnel" value={stats.totalUsers} />
            <StatCard icon={<CreditCard className="text-green-400" />} title="Total Operations" value={stats.totalTransactions} />
            <StatCard icon={<Activity className="text-primary" />} title="Volume (NGN)" value={`₦${(stats.totalVolumeNGN/1000000).toFixed(2)}M`} />
            <StatCard icon={<Clock className="text-yellow-400" />} title="Pending Ops" value={stats.pendingTransactions} />
          </div>
          
          <div className="glass-panel p-6 rounded-2xl">
            <h3 className="text-lg font-bold mb-4">System Health</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span className="text-muted-foreground">Recent Signups (24h)</span>
                <span className="font-bold">{stats.recentSignups}</span>
              </div>
              <div className="flex justify-between border-b border-white/5 pb-2">
                <span className="text-muted-foreground">Completed Transactions</span>
                <span className="font-bold text-green-400">{stats.completedTransactions}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="glass-panel rounded-3xl overflow-hidden border border-white/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/5 border-b border-white/10 text-muted-foreground">
              <tr>
                <th className="p-4">ID</th>
                <th className="p-4">Name</th>
                <th className="p-4">Email</th>
                <th className="p-4">Role</th>
                <th className="p-4">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {usersData?.data?.map(u => (
                <tr key={u.id} className="hover:bg-white/5">
                  <td className="p-4 font-mono">{u.id}</td>
                  <td className="p-4 font-bold">{u.name}</td>
                  <td className="p-4">{u.email}</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-xs ${u.role === 'admin' ? 'bg-primary/20 text-primary' : 'bg-white/10'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="p-4 text-muted-foreground">{format(new Date(u.createdAt), 'MMM d, yyyy')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'transactions' && (
        <div className="glass-panel rounded-3xl overflow-hidden border border-white/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/5 border-b border-white/10 text-muted-foreground">
              <tr>
                <th className="p-4">ID</th>
                <th className="p-4">User</th>
                <th className="p-4">Asset</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Status</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {txData?.data?.map(tx => (
                <tr key={tx.id} className="hover:bg-white/5">
                  <td className="p-4 font-mono">#{tx.id}</td>
                  <td className="p-4">{tx.userEmail}</td>
                  <td className="p-4 font-bold">{tx.crypto}</td>
                  <td className="p-4 font-mono">{tx.amount}</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-xs border ${
                      tx.status === 'completed' ? 'border-green-500/50 text-green-400 bg-green-500/10' :
                      tx.status === 'pending' ? 'border-yellow-500/50 text-yellow-400 bg-yellow-500/10' :
                      'border-red-500/50 text-red-400 bg-red-500/10'
                    }`}>
                      {tx.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="p-4">
                    <Select 
                      defaultValue={tx.status} 
                      onValueChange={(val: any) => handleStatusUpdate(tx.id, val)}
                    >
                      <SelectTrigger className="w-[130px] h-8 text-xs bg-white/5 border-white/10">
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="failed">Failed</SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function TabButton({ active, onClick, children }: any) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
        active ? 'bg-primary/20 text-primary glow-text' : 'text-muted-foreground hover:text-white hover:bg-white/5'
      }`}
    >
      {children}
    </button>
  );
}

function StatCard({ icon, title, value }: any) {
  return (
    <div className="glass-panel p-6 rounded-2xl flex items-center gap-4">
      <div className="p-3 bg-white/5 rounded-xl border border-white/10">
        {icon}
      </div>
      <div>
        <p className="text-sm text-muted-foreground">{title}</p>
        <p className="text-2xl font-bold font-mono">{value}</p>
      </div>
    </div>
  );
}
