import { AlertTriangle, FilePlus2, FileUp, RefreshCw, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useAnalysisBoard } from '../store/useAnalysisBoard'
import { showLoadNotice, useLoadNotice } from '../store/useLoadNotice'
import { ImportDialog } from './ImportDialog'

export function AnalysisToolbar() {
  const [importOpen, setImportOpen] = useState(false)
  const { flip, reset } = useAnalysisBoard.getState()
  const notice = useLoadNotice((s) => s.text)
  const empty = useAnalysisBoard((s) => s.source === 'empty' && s.tree.nodes[s.tree.rootId].children.length === 0)

  return (
    <>
      <div className="grid grid-cols-[2fr_1fr_1fr] gap-1.5">
        <Button
          onClick={() => setImportOpen(true)}
          className="h-8 gap-1.5 rounded-md bg-gradient-to-b from-[#ffc83d] to-[#e09b0c] text-xs font-semibold [&_svg]:size-3.5!"
        >
          <FileUp /> Nhập ván
        </Button>
        <Button variant="outline" onClick={flip} title="Lật bàn cờ (F)" className="h-8 gap-1.5 rounded-md bg-card text-xs [&_svg]:size-3.5!">
          <RefreshCw /> Lật bàn
        </Button>
        <Button
          variant="outline"
          onClick={reset}
          disabled={empty}
          title="Bàn cờ mới từ thế ban đầu"
          className="h-8 gap-1.5 rounded-md bg-card text-xs [&_svg]:size-3.5!"
        >
          <FilePlus2 /> Mới
        </Button>
      </div>
      {notice && (
        <div role="alert" className="flex items-start gap-2 rounded-md bg-red-500/10 px-2.5 py-2 text-xs text-red-300">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
          <span className="flex-1">{notice}</span>
          <button type="button" onClick={() => showLoadNotice(null)} aria-label="Đóng thông báo" className="hover:text-foreground">
            <X className="size-3.5" />
          </button>
        </div>
      )}
      <ImportDialog open={importOpen} onOpenChange={setImportOpen} />
    </>
  )
}
