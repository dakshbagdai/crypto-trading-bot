import ccxt
import pandas as pd
import numpy as np
import logging
import time
import requests
from datetime import datetime, timedelta
from collections import defaultdict
from typing import Dict, List, Tuple, Optional

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class AdvancedTrendBot:
    """
    Advanced Multi-Coin Trading Bot with Trend Detection
    Features:
    - CoinGecko trending coins detection
    - Volume spike detection (>50% increase)
    - RSI/MACD technical analysis
    - LONG/SHORT signals
    - Position management
    """

    def __init__(self, capital: float = 100000.0):
        self.exchange = ccxt.binance({'enableRateLimit': True})
        self.capital = capital
        self.positions = defaultdict(list)
        self.trades_history = []
        self.top_coins = []
        self.trending_coins = []
        self.last_volume_check = {}
        
        logger.info(f'🚀 ADVANCED TREND BOT STARTED | Capital: ${self.capital:,.2f}')

    def get_coingecko_trending(self) -> List[str]:
        """
        Fetch trending coins from CoinGecko
        Returns top 10 trending coins by social interest
        """
        try:
            url = "https://api.coingecko.com/api/v3/search/trending"
            response = requests.get(url, timeout=10)
            data = response.json()
            
            trending = []
            for item in data.get('coins', [])[:10]:
                symbol = item['item']['symbol'].upper()
                trending.append(f"{symbol}/USDT")
            
            logger.info(f"📈 CoinGecko Trending: {', '.join([t.replace('/USDT', '') for t in trending])}")
            return trending
        except Exception as e:
            logger.warning(f"CoinGecko fetch failed: {e}")
            return []

    def get_top_coins_by_volume(self) -> List[str]:
        """
        Get top 50 coins by volume from Binance
        """
        try:
            tickers = self.exchange.fetch_tickers()
            usdt_pairs = [s for s in tickers.keys() if s.endswith('/USDT')]
            sorted_pairs = sorted(
                usdt_pairs, 
                key=lambda x: tickers[x].get('quoteVolume', 0) or 0, 
                reverse=True
            )
            return sorted_pairs[:50]
        except Exception as e:
            logger.error(f"Error fetching top coins: {e}")
            return []

    def detect_volume_spike(self, symbol: str, threshold: float = 1.5) -> bool:
        """
        Detect if volume is >50% higher than average
        threshold: 1.5 = 50% increase
        """
        try:
            ohlcv = self.exchange.fetch_ohlcv(symbol, timeframe='1h', limit=24)
            if not ohlcv or len(ohlcv) < 20:
                return False
            
            volumes = [candle[5] for candle in ohlcv]
            avg_volume = np.mean(volumes[:-1])
            current_volume = volumes[-1]
            
            spike_detected = current_volume > (avg_volume * threshold)
            
            if spike_detected:
                logger.info(f"💥 VOLUME SPIKE {symbol}: {current_volume/avg_volume:.2f}x average")
            
            return spike_detected
        except Exception as e:
            logger.debug(f"Volume check failed for {symbol}: {e}")
            return False

    def fetch_ohlcv(self, symbol: str) -> Optional[pd.DataFrame]:
        """
        Fetch OHLCV data and calculate technical indicators
        """
        try:
            ohlcv = self.exchange.fetch_ohlcv(symbol, timeframe='1m', limit=50)
            if not ohlcv:
                return None
            
            df = pd.DataFrame(ohlcv, columns=['timestamp', 'open', 'high', 'low', 'close', 'volume'])
            df['timestamp'] = pd.to_datetime(df['timestamp'], unit='ms')
            
            # SMA
            df['sma_20'] = df['close'].rolling(20, min_periods=1).mean()
            
            # RSI
            df['rsi'] = self._calculate_rsi(df['close'])
            
            # MACD
            macd_data = self._calculate_macd(df['close'])
            df['macd'] = macd_data['macd']
            df['macd_signal'] = macd_data['signal']
            df['macd_histogram'] = macd_data['histogram']
            
            return df
        except Exception as e:
            logger.debug(f"OHLCV fetch failed for {symbol}: {e}")
            return None

    def _calculate_rsi(self, prices: pd.Series, period: int = 14) -> pd.Series:
        """Calculate RSI indicator"""
        delta = prices.diff()
        gain = (delta.where(delta > 0, 0)).rolling(period, min_periods=1).mean()
        loss = (-delta.where(delta < 0, 0)).rolling(period, min_periods=1).mean()
        rs = gain / loss.replace(0, 1e-10)
        rsi = 100 - (100 / (1 + rs))
        return rsi

    def _calculate_macd(self, prices: pd.Series) -> Dict:
        """Calculate MACD indicator"""
        ema_12 = prices.ewm(span=12, adjust=False).mean()
        ema_26 = prices.ewm(span=26, adjust=False).mean()
        macd = ema_12 - ema_26
        signal = macd.ewm(span=9, adjust=False).mean()
        histogram = macd - signal
        
        return {
            'macd': macd,
            'signal': signal,
            'histogram': histogram
        }

    def generate_signals(self, symbol: str, df: pd.DataFrame) -> Optional[Tuple[str, float]]:
        """
        Generate LONG/SHORT signals based on technical indicators
        Returns: (signal_type, confidence_score)
        """
        if df.empty:
            return None
        
        latest = df.iloc[-1]
        rsi = latest['rsi']
        macd_hist = latest['macd_histogram']
        price = latest['close']
        
        # LONG Signal: RSI < 35 + MACD positive + Volume spike
        if rsi < 35 and macd_hist > 0:
            confidence = min(100, (35 - rsi) * 3 + (macd_hist * 50))
            return ('LONG', confidence)
        
        # SHORT Signal: RSI > 65 + MACD negative + Volume spike
        if rsi > 65 and macd_hist < 0:
            confidence = min(100, (rsi - 65) * 3 + (abs(macd_hist) * 50))
            return ('SHORT', confidence)
        
        return None

    def execute_trade(self, symbol: str, signal_type: str, price: float, confidence: float):
        """Execute a trade"""
        position = {
            'symbol': symbol,
            'type': signal_type,
            'entry_price': price,
            'entry_time': datetime.now(),
            'confidence': confidence,
            'size': 0.01  # Demo position size
        }
        
        self.positions[symbol].append(position)
        self.trades_history.append(position)
        
        logger.info(f"{'🟢 LONG' if signal_type == 'LONG' else '🔴 SHORT'} {symbol} @ ${price:.4f} | Confidence: {confidence:.1f}%")

    def close_trades(self, symbol: str, current_price: float):
        """Close profitable/unprofitable trades"""
        if symbol not in self.positions:
            return
        
        positions_to_close = []
        for i, pos in enumerate(self.positions[symbol]):
            if pos['type'] == 'LONG':
                pnl_pct = ((current_price - pos['entry_price']) / pos['entry_price']) * 100
                # Close if +5% profit or -2% loss
                if pnl_pct > 5 or pnl_pct < -2:
                    positions_to_close.append(i)
                    logger.info(f"✅ CLOSE LONG {symbol} @ ${current_price:.4f} | P&L: {pnl_pct:.2f}%")
            
            elif pos['type'] == 'SHORT':
                pnl_pct = ((pos['entry_price'] - current_price) / pos['entry_price']) * 100
                # Close if +5% profit or -2% loss
                if pnl_pct > 5 or pnl_pct < -2:
                    positions_to_close.append(i)
                    logger.info(f"✅ CLOSE SHORT {symbol} @ ${current_price:.4f} | P&L: {pnl_pct:.2f}%")
        
        for i in sorted(positions_to_close, reverse=True):
            self.positions[symbol].pop(i)

    def scan_and_trade(self):
        """Main scanning loop"""
        # Get coins to scan
        if not self.top_coins:
            self.top_coins = self.get_top_coins_by_volume()
            logger.info(f"Scanning top {len(self.top_coins)} coins")
        
        # Get trending coins (bonus)
        self.trending_coins = self.get_coingecko_trending()
        
        # Combine and prioritize
        priority_coins = self.trending_coins + self.top_coins[:30]
        priority_coins = list(dict.fromkeys(priority_coins))[:25]  # Remove duplicates, limit to 25
        
        trades_executed = 0
        
        for symbol in priority_coins:
            try:
                # Check volume spike
                has_volume_spike = self.detect_volume_spike(symbol)
                
                if not has_volume_spike:
                    continue
                
                # Fetch OHLCV
                df = self.fetch_ohlcv(symbol)
                if df is None or df.empty:
                    continue
                
                latest_price = df.iloc[-1]['close']
                
                # Close existing positions
                self.close_trades(symbol, latest_price)
                
                # Generate signal
                signal = self.generate_signals(symbol, df)
                if signal and len(self.positions[symbol]) < 2:
                    signal_type, confidence = signal
                    self.execute_trade(symbol, signal_type, latest_price, confidence)
                    trades_executed += 1
                    
            except Exception as e:
                logger.debug(f"Error processing {symbol}: {e}")
                continue
        
        # Portfolio status
        total_open = sum(len(p) for p in self.positions.values())
        logger.info(f"📊 Portfolio | Open Positions: {total_open} | Trades Executed: {trades_executed}")

    def run(self):
        """Main bot loop"""
        logger.info("🤖 Bot running... Scanning every 5 seconds\n")
        scan_count = 0
        
        try:
            while True:
                scan_count += 1
                logger.info(f"\n{'='*50} SCAN #{scan_count} {'='*50}")
                
                self.scan_and_trade()
                
                logger.info(f"Next scan in 5 seconds...\n")
                time.sleep(5)
                
        except KeyboardInterrupt:
            logger.info("\n\n⛔ Bot stopped by user")
            self._print_session_summary()

    def _print_session_summary(self):
        """Print trading session summary"""
        logger.info("\n" + "="*60)
        logger.info("SESSION SUMMARY")
        logger.info("="*60)
        logger.info(f"Total Trades: {len(self.trades_history)}")
        logger.info(f"Current Open Positions: {sum(len(p) for p in self.positions.values())}")
        
        if self.trades_history:
            for trade in self.trades_history[-10:]:
                logger.info(f"  {trade['symbol']} - {trade['type']} @ ${trade['entry_price']:.4f}")
        
        logger.info("="*60 + "\n")

if __name__ == '__main__':
    bot = AdvancedTrendBot(capital=100000.0)
    bot.run()
