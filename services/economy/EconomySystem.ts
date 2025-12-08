
import { EconomyState, MarketOrder, RewindDerivative, OrderSide, AssetType } from '../../types';

export class EconomySystem {
  state: EconomyState;
  
  // Market Maker Settings
  private baseComputePrice = 10;
  private priceVolatility = 0.5;
  
  constructor() {
    this.state = {
      balance: 5000, // Starting capital ($CHRON)
      computeInventory: 1000, // Initial ticks
      computeSpotPrice: 10.0,
      entropyTaxRate: 0.01, // 1%
      marketHistory: [],
      activeOrders: [],
      portfolio: []
    };
  }

  /**
   * Updates market conditions based on world state.
   * Higher entropy = Higher compute price (harder to simulate).
   */
  public updateMarket(currentTick: number, totalEntropy: number) {
    // 1. Price Discovery (Entropy Driven Random Walk)
    const entropyFactor = Math.max(1, totalEntropy);
    const noise = (Math.random() - 0.5) * this.priceVolatility;
    
    // Price trends towards entropy level
    let newPrice = this.state.computeSpotPrice + noise + (entropyFactor * 0.01);
    newPrice = Math.max(1.0, Math.min(100.0, newPrice)); // Clamp
    
    this.state.computeSpotPrice = newPrice;
    
    // Record History
    if (currentTick % 10 === 0) {
        this.state.marketHistory.push({ tick: currentTick, price: newPrice });
        if (this.state.marketHistory.length > 50) this.state.marketHistory.shift();
    }

    // 2. Process Passive Income (Data Mining)
    // Small chance to find "Novel Data" and sell it automatically
    if (Math.random() < 0.05) {
        const reward = 50 * entropyFactor; // More chaos = more valuable data
        this.state.balance += reward;
    }

    // 3. Match Orders (Simulated Liquidity)
    this.processOrderBook();
  }

  private processOrderBook() {
    // Simple matching: If Buy Price >= Spot, Fill. If Sell Price <= Spot, Fill.
    this.state.activeOrders.forEach(order => {
        if (order.status !== 'OPEN') return;

        let filled = false;
        if (order.side === 'BUY' && order.price >= this.state.computeSpotPrice) {
            // Deduct Cash, Add Inventory
            const cost = order.amount * order.price;
            if (this.state.balance >= cost) {
                this.state.balance -= cost;
                this.state.computeInventory += order.amount;
                filled = true;
            }
        } else if (order.side === 'SELL' && order.price <= this.state.computeSpotPrice) {
             // Deduct Inventory, Add Cash
             if (this.state.computeInventory >= order.amount) {
                 this.state.computeInventory -= order.amount;
                 this.state.balance += order.amount * order.price;
                 filled = true;
             }
        }

        if (filled) {
            order.status = 'FILLED';
        }
    });
  }

  // --- TRADING API ---

  public submitOrder(side: OrderSide, asset: AssetType, amount: number, price: number): MarketOrder {
    const order: MarketOrder = {
        id: `ORD-${Date.now()}-${Math.random().toString(36).substr(2,4)}`,
        side,
        asset,
        amount,
        price,
        timestamp: Date.now(),
        status: 'OPEN'
    };
    this.state.activeOrders.push(order);
    return order;
  }

  public cancelOrder(id: string) {
      const idx = this.state.activeOrders.findIndex(o => o.id === id);
      if (idx !== -1) {
          this.state.activeOrders[idx].status = 'CANCELLED';
      }
  }

  // --- DERIVATIVES (REWIND RIGHTS) ---

  /**
   * Mint a call option to rewind to `targetTick`.
   * Premium: Cost to buy the contract now.
   * Strike: The fixed cost to execute the rewind later.
   */
  public mintDerivatives(currentTick: number, targetTick: number, expiryTick: number): RewindDerivative | null {
      const duration = expiryTick - currentTick;
      const jumpDistance = currentTick - targetTick;
      
      // Pricing Model:
      // Premium = volatility risk * duration
      // Strike = discounted spot cost
      
      const premium = (duration * 0.5) + (jumpDistance * 0.1);
      
      if (this.state.balance < premium) return null;

      this.state.balance -= premium;

      const contract: RewindDerivative = {
          id: `OPT-${targetTick}-${Date.now()}`,
          targetTick,
          strikePrice: 50, // Flat fee to rewind, bypassing dynamic entropy costs
          premium,
          expiryTick
      };

      this.state.portfolio.push(contract);
      return contract;
  }

  public exerciseDerivative(contractId: string, currentTick: number): number | null {
      const idx = this.state.portfolio.findIndex(c => c.id === contractId);
      if (idx === -1) return null;

      const contract = this.state.portfolio[idx];
      
      if (currentTick > contract.expiryTick) {
          // Expired
          this.state.portfolio.splice(idx, 1);
          return null;
      }

      if (this.state.balance < contract.strikePrice) {
          return null;
      }

      // Execute
      this.state.balance -= contract.strikePrice;
      this.state.portfolio.splice(idx, 1); // Burn contract

      return contract.targetTick;
  }

  // --- CONSUMPTION ---

  public consumeTickCost(): boolean {
      // 1 Compute Credit per Tick
      if (this.state.computeInventory >= 1) {
          this.state.computeInventory -= 1;
          return true;
      }
      return false; // Out of fuel
  }
}
