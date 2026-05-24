import { useAuth } from "@/lib/auth";
import { useLocation } from "wouter";
import { useEffect } from "react";
import { useListTransactions } from "@workspace/api-client-react";
import { format } from "date-fns";
import { SiBitcoin, SiEthereum, SiTether } from "react-icons/si";

export default function Transactions() {
  const { user, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!authLoading && !user) {
      setLocation("/login");
    }
  }, [user, authLoading, setLocation]);

  const { data: txList, isLoading } = useListTransactions(
    {}, 
    { query: { enabled: !!user } }
  );

  if (authLoading || !user) return <div className="p-8">Loading...</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      <header>
        <h1 className="text-3xl font-bold">Transaction History</h1>
        <p className="text-muted-foreground">Complete ledger of your deposits</p>
      </header>

      <div className="glass-panel rounded-3xl overflow-hidden border border-white/10">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-white/5 border-b border-white/10 text-sm text-muted-foreground">
              <tr>
                <th className="p-4 font-medium">Asset</th>
                <th className="p-4 font-medium">Amount</th>
                <th className="p-4 font-medium">Value (NGN)</th>
                <th className="p-4 font-medium">Status</th>
                <th className="p-4 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">Loading ledger...</td></tr>
              ) : txList?.data?.length ? (
                txList.data.map(tx => (
                  <tr key={tx.id} className="hover:bg-white/5 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-white/5 rounded-lg">
                          {tx.crypto === 'BTC' ? <SiBitcoin className="w-4 h-4 text-[#F7931A]"/> : 
                           tx.crypto === 'ETH' ? <SiEthereum className="w-4 h-4 text-[#627EEA]"/> : 
                           <SiTether className="w-4 h-4 text-[#26A17B]"/>}
                        </div>
                        <span className="font-bold">{tx.crypto}</span>
                      </div>
                    </td>
                    <td className="p-4 font-mono">{tx.amount}</td>
                    <td className="p-4 font-mono">₦{tx.nairaAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td className="p-4">
                      <span className={`text-xs px-2 py-1 rounded-full border ${
                        tx.status === 'completed' ? 'border-green-500/50 text-green-400 bg-green-500/10' :
                        tx.status === 'pending' ? 'border-yellow-500/50 text-yellow-400 bg-yellow-500/10' :
                        'border-red-500/50 text-red-400 bg-red-500/10'
                      }`}>
                        {tx.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-4 text-sm text-muted-foreground">
                      {format(new Date(tx.createdAt), 'MMM d, yyyy HH:mm')}
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No transactions found in this sector.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
