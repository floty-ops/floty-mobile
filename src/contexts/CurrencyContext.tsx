// Mirrors floty-frontend-new/lib/context/currency.context.tsx: money is shown in the user's
// currency (profileData.currency, else the last one chosen on this device, else PKR) with the
// web's formatting rules.
import React, {createContext, useCallback, useContext, useEffect, useMemo, useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useAuth} from './AuthContext';

export interface CurrencyInfo {
  code: string;
  symbol: string;
  name: string;
}

export const SUPPORTED_CURRENCIES: CurrencyInfo[] = [
  {code: 'PKR', symbol: 'Rs.', name: 'Pakistani Rupee'},
  {code: 'USD', symbol: '$', name: 'US Dollar'},
  {code: 'EUR', symbol: '€', name: 'Euro'},
  {code: 'GBP', symbol: '£', name: 'British Pound'},
  {code: 'AED', symbol: 'د.إ', name: 'UAE Dirham'},
  {code: 'SAR', symbol: '﷼', name: 'Saudi Riyal'},
  {code: 'INR', symbol: '₹', name: 'Indian Rupee'},
  {code: 'CAD', symbol: 'C$', name: 'Canadian Dollar'},
  {code: 'AUD', symbol: 'A$', name: 'Australian Dollar'},
  {code: 'JPY', symbol: '¥', name: 'Japanese Yen'},
];

const DEFAULT_CURRENCY = 'PKR';
const STORAGE_KEY = 'floty_currency';
const isSupported = (code?: string | null) => !!code && SUPPORTED_CURRENCIES.some(c => c.code === code);

type FormatOptions = {showDecimals?: boolean; compact?: boolean};

interface CurrencyContextType {
  currency: string;
  currencyConfig: CurrencyInfo;
  formatCurrency: (amount: number | string | null | undefined, options?: FormatOptions) => string;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

const group = (value: number, decimals: number) =>
  value.toLocaleString('en-US', {minimumFractionDigits: decimals, maximumFractionDigits: decimals});

function compactNumber(value: number): string {
  const abs = Math.abs(value);
  const units: [number, string][] = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
  for (const [size, suffix] of units) {
    if (abs >= size) return `${Number((value / size).toFixed(1))}${suffix}`;
  }
  return String(value);
}

export function formatMoney(config: CurrencyInfo, amount: number | string | null | undefined, options?: FormatOptions): string {
  if (amount === null || amount === undefined || amount === '') return '—';
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(num)) return '—';
  const symbol = config.symbol;
  const separator = symbol.length > 1 || /^[A-Z]/.test(symbol) ? ' ' : '';
  if (options?.compact && Math.abs(num) >= 1000) return `${symbol}${separator}${compactNumber(num)}`;
  const decimals = options?.showDecimals !== undefined ? (options.showDecimals ? 2 : 0) : num % 1 !== 0 ? 2 : 0;
  return `${symbol}${separator}${group(num, decimals)}`;
}

export function CurrencyProvider({children}: {children: React.ReactNode}) {
  const {user} = useAuth();
  const [currency, setCurrency] = useState(DEFAULT_CURRENCY);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then(saved => {
        if (isSupported(saved)) setCurrency(saved!);
      })
      .catch(() => undefined);
  }, []);

  const profileCurrency = user?.profileData?.currency;
  useEffect(() => {
    if (!isSupported(profileCurrency)) return;
    setCurrency(profileCurrency);
    AsyncStorage.setItem(STORAGE_KEY, profileCurrency).catch(() => undefined);
  }, [profileCurrency]);

  const currencyConfig = SUPPORTED_CURRENCIES.find(c => c.code === currency) ?? SUPPORTED_CURRENCIES[0];
  const formatCurrency = useCallback(
    (amount: number | string | null | undefined, options?: FormatOptions) => formatMoney(currencyConfig, amount, options),
    [currencyConfig],
  );
  const value = useMemo(() => ({currency, currencyConfig, formatCurrency}), [currency, currencyConfig, formatCurrency]);
  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyContextType {
  const context = useContext(CurrencyContext);
  if (context) return context;
  const fallback = SUPPORTED_CURRENCIES[0];
  return {currency: fallback.code, currencyConfig: fallback, formatCurrency: (amount, options) => formatMoney(fallback, amount, options)};
}
