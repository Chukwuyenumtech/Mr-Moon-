import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation } from "wouter";
import { useGetCryptoPrices, useCreateTransaction } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { SiBitcoin, SiEthereum, SiTether } from "react-icons/si";

export default function Deposit() {
  const { user, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const [selectedCrypto, setSelectedCrypto] = useState<'BTC' | 'ETH' | 'USDT'>('BTC');
  const [amount, setAmount] = useState("");
  const [showPayment, setShowPayment] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      setLocation("/login");
    }
  }, [user, authLoading, setLocation]);

  const { data: prices } = useGetCryptoPrices({
    query: { enabled: !!user, refetchInterval: 15000 }
  });

  const createTxMutation = useCreateTransaction();

  if (authLoading || !user) return <div className="p-8">Loading...</div>;

  const currentPrice = prices ? prices[selectedCrypto].priceNGN : 0;
  const numAmount = parseFloat(amount) || 0;
  const estimatedNaira = numAmount * currentPrice;

  const handleProceed = () => {
    if (numAmount <= 0) {
      toast({ title: "Invalid Amount", description: "Please enter an amount greater than 0", variant: "destructive" });
      return;
    }
    
    // Create transaction in pending state
    createTxMutation.mutate(
      { data: { crypto: selectedCrypto, amount: numAmount } },
      {
        onSuccess: (tx) => {
          setShowPayment(true);
        },
        onError: (err) => {
          toast({ title: "Error", description: err.data?.error || "Failed to initialize deposit", variant: "destructive" });
        }
      }
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <header>
        <h1 className="text-3xl font-bold">Initiate Deposit</h1>
        <p className="text-muted-foreground">Add funds to your Mr Moon portfolio</p>
      </header>

      {!showPayment ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel p-6 md:p-8 rounded-3xl"
        >
          <div className="space-y-8">
            <div className="space-y-4">
              <Label className="text-lg">Select Asset</Label>
              <div className="grid grid-cols-3 gap-4">
                <CryptoSelectBtn 
                  active={selectedCrypto === 'BTC'} 
                  onClick={() => setSelectedCrypto('BTC')}
                  icon={<SiBitcoin className="w-6 h-6 text-[#F7931A]" />}
                  symbol="BTC"
                />
                <CryptoSelectBtn 
                  active={selectedCrypto === 'ETH'} 
                  onClick={() => setSelectedCrypto('ETH')}
                  icon={<SiEthereum className="w-6 h-6 text-[#627EEA]" />}
                  symbol="ETH"
                />
                <CryptoSelectBtn 
                  active={selectedCrypto === 'USDT'} 
                  onClick={() => setSelectedCrypto('USDT')}
                  icon={<SiTether className="w-6 h-6 text-[#26A17B]" />}
                  symbol="USDT"
                />
              </div>
            </div>

            <div className="space-y-4">
              <Label className="text-lg">Deposit Amount ({selectedCrypto})</Label>
              <Input 
                type="number" 
                min="0"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="h-16 text-2xl font-mono bg-white/5 border-white/10"
              />
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Current Rate: ₦{currentPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                <span>Estimated Value: <span className="text-white font-bold">₦{estimatedNaira.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></span>
              </div>
            </div>

            <Button 
              className="w-full h-14 text-lg bg-primary hover:bg-primary/90 glow-box text-primary-foreground"
              onClick={handleProceed}
              disabled={createTxMutation.isPending || numAmount <= 0}
            >
              {createTxMutation.isPending ? "Initializing..." : "Proceed to Payment"}
            </Button>
          </div>
        </motion.div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-6"
        >
          <div className="glass-panel p-6 rounded-2xl flex justify-between items-center">
            <div>
              <p className="text-muted-foreground">Awaiting Deposit</p>
              <p className="font-mono font-bold text-xl">{numAmount} {selectedCrypto}</p>
            </div>
            <Button variant="outline" className="border-white/20 hover:bg-white/10" onClick={() => setLocation("/transactions")}>
              View Transactions
            </Button>
          </div>

          <div className="glass-panel rounded-3xl overflow-hidden p-1 bg-white/5">
            {/* The NOWPayments iframe integration */}
            <iframe 
              src="https://nowpayments.io/payment/?iid=5216785317" 
              width="100%" 
              height="700" 
              className="border-0 rounded-3xl bg-white"
              title="Crypto Payment Gateway"
            />
          </div>
        </motion.div>
      )}
    </div>
  );
}

function CryptoSelectBtn({ active, onClick, icon, symbol }: any) {
  return (
    <button
      onClick={onClick}
      className={`p-4 rounded-2xl border flex flex-col items-center gap-2 transition-all ${
        active 
          ? 'border-primary bg-primary/10 shadow-[0_0_15px_rgba(0,0,0,0.5)] shadow-primary/30' 
          : 'border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/20'
      }`}
    >
      {icon}
      <span className="font-bold">{symbol}</span>
    </button>
  );
}
