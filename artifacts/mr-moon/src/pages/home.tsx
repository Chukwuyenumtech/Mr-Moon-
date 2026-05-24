import { motion } from "framer-motion";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { useGetCryptoPrices } from "@workspace/api-client-react";
import { SiBitcoin, SiEthereum, SiTether } from "react-icons/si";
import { ArrowRight, Shield, Zap, Globe } from "lucide-react";

export default function Home() {
  // Prices are pushed via WebSocket (useLivePrices in App.tsx) — no polling needed
  const { data: prices } = useGetCryptoPrices();

  return (
    <div className="flex flex-col gap-24 pb-20">
      {/* Hero Section */}
      <section className="relative pt-20 pb-10 md:pt-32 md:pb-20 text-center">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8 }}
          className="relative z-10 max-w-4xl mx-auto space-y-8"
        >
          <h1 className="text-5xl md:text-7xl font-bold tracking-tighter">
            Your Gateway to the <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-purple-400 glow-text">Crypto Cosmos</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Trade BTC, ETH, and USDT with instant Naira settlement. 
            Experience the next generation of Nigerian digital asset exchange.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link href="/register">
              <Button size="lg" className="text-lg px-8 h-14 bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_0_20px_rgba(0,0,0,0.5)] shadow-primary/50">
                Launch Platform <ArrowRight className="ml-2" />
              </Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="outline" className="text-lg px-8 h-14 glass-panel border-white/20 hover:bg-white/10">
                Access Console
              </Button>
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Live Ticker */}
      <section className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <TickerCard 
            icon={<SiBitcoin className="w-8 h-8 text-[#F7931A]" />}
            symbol="BTC"
            name="Bitcoin"
            price={prices?.BTC?.priceNGN}
            change={prices?.BTC?.change24h}
          />
          <TickerCard 
            icon={<SiEthereum className="w-8 h-8 text-[#627EEA]" />}
            symbol="ETH"
            name="Ethereum"
            price={prices?.ETH?.priceNGN}
            change={prices?.ETH?.change24h}
          />
          <TickerCard 
            icon={<SiTether className="w-8 h-8 text-[#26A17B]" />}
            symbol="USDT"
            name="Tether"
            price={prices?.USDT?.priceNGN}
            change={prices?.USDT?.change24h}
          />
        </div>
      </section>

      {/* Features */}
      <section className="container mx-auto px-4 text-center">
        <h2 className="text-3xl font-bold mb-12">Engineered for Excellence</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <FeatureCard 
            icon={<Zap className="w-10 h-10 text-primary" />}
            title="Light-speed Execution"
            description="Our matching engine executes trades in milliseconds, ensuring you never miss a market move."
          />
          <FeatureCard 
            icon={<Shield className="w-10 h-10 text-primary" />}
            title="Fort Knox Security"
            description="Cold storage, multi-sig wallets, and enterprise-grade encryption keep your assets secure."
          />
          <FeatureCard 
            icon={<Globe className="w-10 h-10 text-primary" />}
            title="Deep Liquidity"
            description="Access global liquidity pools directly from Nigeria with competitive spreads."
          />
        </div>
      </section>
    </div>
  );
}

function TickerCard({ icon, symbol, name, price, change }: any) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="glass-panel p-6 rounded-2xl flex items-center justify-between hover:bg-white/10 transition-colors cursor-default"
    >
      <div className="flex items-center gap-4">
        <div className="p-3 rounded-xl bg-white/5">
          {icon}
        </div>
        <div>
          <h3 className="font-bold text-lg">{symbol}</h3>
          <p className="text-sm text-muted-foreground">{name}</p>
        </div>
      </div>
      <div className="text-right">
        <div className="font-mono font-bold text-lg">
          {price ? `₦${price.toLocaleString()}` : 'Loading...'}
        </div>
        {change != null && (
          <div className={`text-sm font-medium ${change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {change >= 0 ? '+' : ''}{change.toFixed(2)}%
          </div>
        )}
      </div>
    </motion.div>
  );
}

function FeatureCard({ icon, title, description }: any) {
  return (
    <div className="glass-panel p-8 rounded-2xl flex flex-col items-center gap-4 hover:border-primary/50 transition-colors">
      <div className="p-4 rounded-full bg-primary/10 mb-4 glow-box">
        {icon}
      </div>
      <h3 className="text-xl font-bold">{title}</h3>
      <p className="text-muted-foreground">{description}</p>
    </div>
  );
}
