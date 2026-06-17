import { useState, useEffect, useCallback, useRef } from 'react';
import Taro from '@tarojs/taro';

export interface UseFilteredListOptions<T, F extends Record<string, unknown>> {
  initialData: T[];
  initialFilters: F;
  filterFn: (data: T[], filters: F) => T[];
  enablePullDownRefresh?: boolean;
  logPrefix?: string;
  refreshDelay?: number;
}

export interface UseFilteredListResult<T, F extends Record<string, unknown>> {
  filteredList: T[];
  filters: F;
  setFilters: React.Dispatch<React.SetStateAction<F>>;
  updateFilter: <K extends keyof F>(key: K, value: F[K]) => void;
  sourceData: T[];
  setSourceData: React.Dispatch<React.SetStateAction<T[]>>;
  refresh: () => void;
}

export function useFilteredList<T, F extends Record<string, unknown>>(
  options: UseFilteredListOptions<T, F>
): UseFilteredListResult<T, F> {
  const {
    initialData,
    initialFilters,
    filterFn,
    enablePullDownRefresh = true,
    logPrefix = '',
    refreshDelay = 1000,
  } = options;

  const [sourceData, setSourceData] = useState<T[]>(initialData);
  const [filters, setFilters] = useState<F>(initialFilters);
  const [filteredList, setFilteredList] = useState<T[]>(initialData);

  const filterFnRef = useRef(filterFn);
  filterFnRef.current = filterFn;

  const refresh = useCallback(() => {
    const filtered = filterFnRef.current(sourceData, filters);
    const filterDetails = Object.entries(filters)
      .map(([k, v]) => `${k}:${String(v)}`)
      .join(', ');
    console.log(
      `${logPrefix} 筛选列表，${filterDetails}，数量:`,
      filtered.length
    );
    setFilteredList(filtered);
  }, [sourceData, filters, logPrefix]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const updateFilter = useCallback(
    <K extends keyof F>(key: K, value: F[K]) => {
      console.log(`${logPrefix} 更新筛选条件:`, String(key), value);
      setFilters((prev) => ({ ...prev, [key]: value }));
    },
    [logPrefix]
  );

  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  const logPrefixRef = useRef(logPrefix);
  logPrefixRef.current = logPrefix;

  const refreshDelayRef = useRef(refreshDelay);
  refreshDelayRef.current = refreshDelay;

  const handlePullDownRefresh = useCallback(() => {
    console.log(`${logPrefixRef.current} 下拉刷新`);
    setTimeout(() => {
      refreshRef.current();
      Taro.stopPullDownRefresh();
    }, refreshDelayRef.current);
  }, []);

  useEffect(() => {
    if (!enablePullDownRefresh) return;

    if (typeof Taro.onPullDownRefresh === 'function') {
      Taro.onPullDownRefresh(handlePullDownRefresh);
      return () => {
        if (typeof Taro.offPullDownRefresh === 'function') {
          Taro.offPullDownRefresh(handlePullDownRefresh);
        }
      };
    }
  }, [enablePullDownRefresh, handlePullDownRefresh]);

  return {
    filteredList,
    filters,
    setFilters,
    updateFilter,
    sourceData,
    setSourceData,
    refresh,
  };
}
