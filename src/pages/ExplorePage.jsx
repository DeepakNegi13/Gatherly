import Skeleton from "#components/common/Skeleton"
import EventFilterBar from "#components/events/EventFilterBar"
import api from "#lib/axios"
import { useDispatch, useSelector } from "react-redux"
import EventCard from "../components/events/EventCard"
import { Bookmark, MapPin, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { useInView } from "react-intersection-observer"
import { useSearchParams } from "react-router-dom"
import { formate } from "../store/slices/filterSlice"

export default function ExplorePage() {
  // Events and pagination state are kept together so the screen can append or replace results.
  const [events, setEvents] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [pagination, setPagination] = useState({ page: 1, total: 0, hasMore: false })
  const filter = useSelector(state => state.filterSlice)
  const [searchParams] = useSearchParams()
  const dispatch = useDispatch()
  const activeRequestId = useRef(0)
  async function fetchEvents(page = 1, append = false) {
    const thisRequestId = ++activeRequestId.current
    // Show the initial skeleton for page one and a footer state for later pages.
    if (page === 1) {
      setIsLoading(true)
    } else {
      setIsLoadingMore(true)
    }
    const params = new URLSearchParams()
    params.set("page", page)
    if (filter.formate) {
      params.set("format", filter.formate)
    }
    try {
      const { data: events, pagination } = await api.get(`/api/events?${params.toString()}`)
      if (thisRequestId !== activeRequestId.current) {
        return
      }
      if (append) {
        setEvents(prev => [...prev, ...events])
      } else {
        setEvents(events)
      }

      setPagination(pagination)
    } catch (error) {
      console.log(error)
    }

    setIsLoading(false)
    setIsLoadingMore(false)
  }

  const { ref: observerRef, inView } = useInView({ threshold: 0.5 })

  useEffect(() => {
    const urlFormat = searchParams.get("format")

    if (urlFormat) {
      dispatch(formate(urlFormat))
    } else {
      dispatch(formate(""))
    }
  }, [searchParams, dispatch])

  useEffect(() => {
    // Fetch the first page once after the Explore route mounts.
    fetchEvents(1, false)
  }, [filter.formate])

  useEffect(() => {
    // Only request another page after the sentinel is visible and pagination confirms availability.
    if (inView && pagination.hasMore && !isLoading && !isLoadingMore) {
      let timer = setTimeout(() => {
        // Delay briefly so loading feedback can render before the API request.
        fetchEvents(pagination.page + 1, true)
      }, 200)

      return () => clearTimeout(timer)
    }
  }, [inView])

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 pb-20">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#111] tracking-tight">Explore Curated Gatherings</h1>
        <p className="text-sm text-stone-600">Discover summits, masterclasses, acoustic shows, and retreats across India</p>
      </div>

      {/* Filter and Search Bar */}
      <EventFilterBar />

      {/* Results Header with Active Filter Tags */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-stone-500 pt-2 border-b border-[#EBE8DF] pb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span>
            Showing <strong className="text-stone-800">{events.length}</strong> events
          </span>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-orange-50 text-[#C2410C] border border-orange-200">
            <span>
              <MapPin />
            </span>
            <span>City: Bengaluru</span>
            <button type="button" className="hover:text-rose-700 ml-0.5 cursor-pointer" aria-label="Remove city filter">
              <X />
            </button>
          </span>

          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-stone-100 text-stone-800 border border-stone-200">
            <span className="text-[#E65100]">
              <Bookmark />
            </span>
            <span>Category: Technology & AI</span>
            <button type="button" className="hover:text-rose-700 ml-0.5 cursor-pointer" aria-label="Remove category filter">
              ✕
            </button>
          </span>
        </div>
      </div>
      <div className="space-y-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {isLoading ?
            [...Array(8)].map((_, id) => <Skeleton key={id} />)
          : events.map(event => {
              return <EventCard key={event._id || event.id} event={event} />
            })
          }
        </div>
      </div>
      {/* The intersection sentinel triggers the next API page when it enters the viewport. */}
      {/* Bottom indicator */}
      <div ref={observerRef} className="py-6 flex justify-center ">
        {pagination.hasMore && (
          <div className="flex items-center gap-2 text-xs text-stone-500">
            <span className="w-4 h-4 border-2 border-[#E65100] border-t-transparent rounded-full animate-spin" />
            <span>Unfolding more community gatherings...</span>
          </div>
        )}
      </div>
    </div>
  )
}
