import { useAuth } from "@/lib/auth";
import { useLocation, Link } from "wouter";
import { useEffect } from "react";
import { 
  useGetTransactionSummary, 
  useGetCryptoPrices, 
  useListTransactions 
} from "@workspace/api-client-react";
import { motion } from "framer-motion";
import { SiBitcoin, SiEthereum, SiTether } from "react-icons/si";
import { format } from "date-fns";
import { ArrowDownToLine, ArrowUpRight, CheckCircle2, Clock, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const { user, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!authLoading && !user) {
      setLocation("/login");
    }
    if (user?.role === 'admin') {
      setLocation("/admin");
    }
  }, [user, authLoading, setLocation]);

  const { data: summary } = useGetTransactionSummary({
    query: { enabled: !!user }
  });

  const { data: prices } = useGetCryptoPrices({
    query: { enabled: !!user, refetchInterval: 15000 }
  });

  const { data: recentTx } = useListTransactions(
    { limit: 5 },
    { query: { enabled: !!user } }
  );

  if (authLoading || !user) return <div className="p-8 text-center">Loading...</div>;

  return (
    <div className="space-y-8 pb-12">
      <header>
        <h1 className="text-3xl font-bold">Commander {user.name}</h1>
        <p className="text-muted-foreground">Welcome to your orbital control panel</p>
      </header>

      {/* Portfolio Summary */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="col-span-1 md:col-span-2 glass-panel p-8 rounded-3xl relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <ArrowUpRight className="w-32 h-32" />
          </div>
          <p className="text-muted-foreground font-medium mb-2">Total Portfolio Value</p>
          <h2 className="text-4xl md:text-5xl font-mono font-bold tracking-tight glow-text text-white">
            ₦{summary?.totalNaira ? summary.totalNaira.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "0.00"}
          </h2>
          
          <div className="mt-8 flex gap-4">
            <Link href="/deposit">
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90 glow-box">
                <ArrowDownToLine className="w-4 h-4 mr-2" /> Deposit Crypto
              </Button>
            </Link>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="glass-panel p-8 rounded-3xl"
        >
          <p className="text-muted-foreground font-medium mb-4">Transaction Status</p>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2 text-green-400">
                <CheckCircle2 className="w-5 h-5" /> Completed
              </div>
              <span className="font-bold">{summary?.completedCount || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2 text-yellow-400">
                <Clock className="w-5 h-5" /> Pending
              </div>
              <span className="font-bold">{summary?.pendingCount || 0}</span>
            </div>
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2 text-red-400">
                <XCircle className="w-5 h-5" /> Failed
              </div>
              <span className="font-bold">{summary?.failedCount || 0}</span>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Asset Cards */}
      <section>
        <h3 className="text-xl font-bold mb-4">Your Assets</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <AssetCard 
            symbol="BTC"
            name="Bitcoin"
            icon={<SiBitcoin className="text-[#F7931A]" />}
            amount={summary?.bySymbol?.BTC || 0}
            price={prices?.BTC?.priceNGN || 0}
          />
          <AssetCard 
            symbol="ETH"
            name="Ethereum"
            icon={<SiEthereum className="text-[#627EEA]" />}
            amount={summary?.bySymbol?.ETH || 0}
            price={prices?.ETH?.priceNGN || 0}
          />
          <AssetCard 
            symbol="USDT"
            name="Tether"
            icon={<SiTether className="text-[#26A17B]" />}
            amount={summary?.bySymbol?.USDT || 0}
            price={prices?.USDT?.priceNGN || 0}
          />
        </div>
      </section>

      {/* Recent Transactions */}
      <section>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold">Recent Operations</h3>
          <Link href="/transactions" className="text-primary hover:text-white text-sm">View All</Link>
        </div>
        <div className="glass-panel rounded-2xl overflow-hidden">
          {recentTx?.data?.length ? (
            <div className="divide-y divide-white/5">
              {recentTx.data.map(tx => (
                <div key={tx.id} className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-white/5 rounded-lg">
                      {tx.crypto === 'BTC' ? <SiBitcoin className="w-5 h-5 text-[#F7931A]"/> : 
                       tx.crypto === 'ETH' ? <SiEthereum className="w-5 h-5 text-[#627EEA]"/> : 
                       <SiTether className="w-5 h-5 text-[#26A17B]"/>}
                    </div>
                    <div>
                      <p className="font-bold">Deposit {tx.crypto}</p>
                      <p className="text-xs text-muted-foreground">{format(new Date(tx.createdAt), 'MMM d, yyyy HH:mm')}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-bold">+{tx.amount} {tx.crypto}</p>
                    <p className="text-xs text-muted-foreground">~₦{tx.nairaAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                  </div>
                  <div className="w-24 text-right">
                    <span className={`text-xs px-2 py-1 rounded-full border ${
                      tx.status === 'completed' ? 'border-green-500/50 text-green-400 bg-green-500/10' :
                      tx.status === 'pending' ? 'border-yellow-500/50 text-yellow-400 bg-yellow-500/10' :
                      'border-red-500/50 text-red-400 bg-red-500/10'
                    }`}>
                      {tx.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-muted-foreground">
              No recent transactions. Initiate a deposit to see it here.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function AssetCard({ symbol, name, icon, amount, price }: any) {
  const value = amount * price;
  return (
    <div className="glass-panel p-6 rounded-2xl">
      <div className="flex items-center gap-3 mb-6">
        <div className="text-2xl">{icon}</div>
        <div>
          <h4 className="font-bold">{symbol}</h4>
          <p className="text-xs text-muted-foreground">{name}</p>
        </div>
      </div>
      <div className="space-y-1">
        <p className="font-mono text-2xl font-bold">{amount}</p>
        <p className="text-sm text-muted-foreground">≈ ₦{value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
      </div>
    </div>
  );
}
