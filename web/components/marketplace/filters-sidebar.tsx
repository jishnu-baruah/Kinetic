"use client"
import { Search, X, Filter as FilterIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { COMMON_ACTIONS, LEGACY_ACTION } from "@/types/dataset"

const categories = ["Left Hand", "Right Hand", "Thumb", "Index", "Middle", "Ring", "Pinky"]

// Available action types for filtering
const actionTypeOptions = [
  ...COMMON_ACTIONS.map(action => ({
    id: action.id,
    name: action.name,
    category: action.category
  })),
  {
    id: 'custom',
    name: 'Custom Actions',
    category: 'custom' as const
  },
  {
    id: 'legacy',
    name: 'Legacy Data',
    category: 'legacy' as const
  }
]

export interface FilterState {
  search: string
  categories: string[]
  actionTypes: string[]
  minHz: number
  maxHz: number
  verifiedOnly: boolean
  excludeLegacy: boolean
  sort: string
}

interface FiltersSidebarProps {
  filters: FilterState
  onFiltersChange: (filters: FilterState) => void
  isOpen: boolean
  onClose: () => void
}

export function FiltersSidebar({ filters, onFiltersChange, isOpen, onClose }: FiltersSidebarProps) {
  const toggleCategory = (category: string) => {
    const newCategories = filters.categories.includes(category)
      ? filters.categories.filter((c) => c !== category)
      : [...filters.categories, category]
    onFiltersChange({ ...filters, categories: newCategories })
  }

  const toggleActionType = (actionType: string) => {
    const newActionTypes = filters.actionTypes.includes(actionType)
      ? filters.actionTypes.filter((a) => a !== actionType)
      : [...filters.actionTypes, actionType]
    onFiltersChange({ ...filters, actionTypes: newActionTypes })
  }

  const clearFilters = () => {
    onFiltersChange({
      search: "",
      categories: [],
      actionTypes: [],
      minHz: 1,
      maxHz: 1000,
      verifiedOnly: false,
      excludeLegacy: false,
      sort: "newest",
    })
  }

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={onClose} />}

      {/* Sidebar */}
      <aside
        className={`
          fixed left-0 top-16 z-50 h-[calc(100vh-4rem)] w-80 
          transform overflow-y-auto border-r border-white/5 bg-[#0a0a0f]/80 backdrop-blur-xl
          transition-transform lg:static lg:z-auto lg:h-auto lg:transform-none
          ${isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        <div className="p-6">
          {/* Header */}
          <div className="mb-6 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-white">Filters</h3>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white" onClick={clearFilters}>
                Clear all
              </Button>
              <button className="lg:hidden text-gray-400 hover:text-white" onClick={onClose}>
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="mb-6">
            <Label className="mb-2 block text-sm text-gray-400">Search</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Search actions, movements..."
                value={filters.search}
                onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
                className="border-white/5 bg-white/[0.02] pl-10 text-white placeholder:text-gray-500 transition-colors duration-300 focus:border-purple-500/20"
              />
            </div>
            <p className="mt-1 text-xs text-gray-400">
              Search by action type, description, or movement
            </p>
          </div>

          {/* Action Types */}
          <div className="mb-6">
            <Label className="mb-3 block text-sm text-gray-400">Action Types</Label>
            <div className="space-y-2">
              {actionTypeOptions.map((actionType) => (
                <button
                  key={actionType.id}
                  onClick={() => toggleActionType(actionType.name)}
                  className={`
                    flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-all duration-300
                    ${filters.actionTypes.includes(actionType.name)
                      ? "border border-purple-500/30 bg-purple-500/10 text-white"
                      : "border border-white/5 bg-white/[0.02] text-gray-400 hover:border-purple-500/20 hover:text-white"
                    }
                  `}
                >
                  <span>{actionType.name}</span>
                  <span className={`text-xs px-1.5 py-0.5 rounded ${actionType.category === 'legacy'
                    ? 'bg-amber-500/20 text-amber-300'
                    : actionType.category === 'custom'
                      ? 'bg-blue-500/20 text-blue-300'
                      : 'bg-green-500/20 text-green-300'
                    }`}>
                    {actionType.category}
                  </span>
                </button>
              ))}
            </div>

            {/* Quick action type filters */}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={() => onFiltersChange({
                  ...filters,
                  actionTypes: COMMON_ACTIONS.map(a => a.name)
                })}
                className="text-xs text-purple-300 hover:text-purple-200 underline"
              >
                Select Common
              </button>
              <button
                onClick={() => onFiltersChange({
                  ...filters,
                  actionTypes: []
                })}
                className="text-xs text-gray-400 hover:text-gray-300 underline"
              >
                Clear All
              </button>
            </div>
          </div>

          {/* Categories */}
          <div className="mb-6">
            <Label className="mb-3 block text-sm text-gray-400">Categories</Label>
            <div className="flex flex-wrap gap-2">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => toggleCategory(category)}
                  className={`
                    rounded-full px-3 py-1.5 text-sm transition-all duration-300
                    ${filters.categories.includes(category)
                      ? "border border-purple-500/30 bg-purple-500/10 text-white"
                      : "border border-white/5 bg-white/[0.02] text-gray-400 hover:border-purple-500/20 hover:text-white"
                    }
                  `}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {/* Sampling Rate */}
          <div className="mb-6">
            <Label className="mb-3 block text-sm text-gray-400">Sampling Rate (Hz)</Label>
            <div className="space-y-4">
              <Slider
                value={[filters.minHz, filters.maxHz]}
                onValueChange={([min, max]) => onFiltersChange({ ...filters, minHz: min, maxHz: max })}
                min={1}
                max={1000}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-sm text-gray-400">
                <span>{filters.minHz}Hz</span>
                <span>{filters.maxHz}Hz</span>
              </div>
            </div>
          </div>

          {/* Verified Only */}
          <div className="mb-6">
            <div className="flex items-center justify-between">
              <Label className="text-sm text-white">Verified Only</Label>
              <Switch
                checked={filters.verifiedOnly}
                onCheckedChange={(checked) => onFiltersChange({ ...filters, verifiedOnly: checked })}
              />
            </div>
            <p className="mt-1 text-xs text-gray-400">Only show wallet verified creators</p>
          </div>

          {/* Exclude Legacy */}
          <div className="mb-6">
            <div className="flex items-center justify-between">
              <Label className="text-sm text-white">Hide Legacy Data</Label>
              <Switch
                checked={filters.excludeLegacy}
                onCheckedChange={(checked) => onFiltersChange({ ...filters, excludeLegacy: checked })}
              />
            </div>
            <p className="mt-1 text-xs text-gray-400">Hide datasets without specific action types</p>
          </div>

          {/* Sort */}
          <div className="mb-6">
            <Label className="mb-2 block text-sm text-gray-400">Sort by</Label>
            <Select value={filters.sort} onValueChange={(value) => onFiltersChange({ ...filters, sort: value })}>
              <SelectTrigger className="border-white/5 bg-white/[0.02] text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-white/10 bg-[#0a0a0f]/95 backdrop-blur-xl">
                <SelectItem value="newest">Newest</SelectItem>
                <SelectItem value="verified">Most Verified</SelectItem>
                <SelectItem value="used">Most Used</SelectItem>
                <SelectItem value="rate">Highest Sample Rate</SelectItem>
                <SelectItem value="action_type">Action Type</SelectItem>
                <SelectItem value="quality">Data Quality</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Active Filters Summary */}
          {(filters.actionTypes.length > 0 || filters.categories.length > 0 || filters.excludeLegacy || filters.search) && (
            <div className="mb-6 rounded-xl border border-purple-500/20 bg-purple-500/5 p-4">
              <h4 className="mb-2 text-sm font-medium text-purple-300">Active Filters</h4>
              <div className="space-y-2 text-xs">
                {filters.search && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Search:</span>
                    <span className="text-white">"{filters.search}"</span>
                  </div>
                )}
                {filters.actionTypes.length > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Action Types:</span>
                    <span className="text-white">{filters.actionTypes.length} selected</span>
                  </div>
                )}
                {filters.categories.length > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Categories:</span>
                    <span className="text-white">{filters.categories.length} selected</span>
                  </div>
                )}
                {filters.excludeLegacy && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">Legacy Data:</span>
                    <span className="text-amber-300">Hidden</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
