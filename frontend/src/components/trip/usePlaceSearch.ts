'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { PlaceLite, placesApi } from '@/lib/tripEditing'

/**
 * Searches /api/v1/places. The keyword is debounced; changing category/city searches right away.
 * Out-of-order responses are discarded so a slow request can never overwrite a newer one.
 */
export function usePlaceSearch({ search, category, city, pageSize = 9 }: { search: string; category: string; city: string; pageSize?: number }) {
  const [items, setItems] = useState<PlaceLite[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const requestId = useRef(0)
  const firstRun = useRef(true)

  const run = useCallback(async (nextPage: number, append: boolean) => {
    const id = ++requestId.current
    append ? setLoadingMore(true) : setLoading(true)
    setError(null)
    try {
      const res = await placesApi.search({ search, category, city, page: nextPage, limit: pageSize })
      if (id !== requestId.current) return
      setItems((prev) => (append ? [...prev, ...res.items.filter((n) => !prev.some((p) => p.id === n.id))] : res.items))
      setPage(res.pagination.page)
      setTotalPages(res.pagination.totalPages)
      setTotal(res.pagination.total)
    } catch (e: any) {
      if (id !== requestId.current) return
      setError(e.message || 'Không thể tìm kiếm địa điểm')
      if (!append) setItems([])
    } finally {
      if (id === requestId.current) {
        setLoading(false)
        setLoadingMore(false)
      }
    }
  }, [search, category, city, pageSize])

  useEffect(() => {
    const delay = firstRun.current ? 0 : 350
    firstRun.current = false
    const t = setTimeout(() => run(1, false), delay)
    return () => clearTimeout(t)
  }, [run])

  return {
    items, loading, loadingMore, error, total,
    hasMore: page < totalPages,
    loadMore: () => run(page + 1, true),
  }
}
