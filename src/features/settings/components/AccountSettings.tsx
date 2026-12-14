import { TriangleAlert } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { deleteAccount, NICKNAME_MAX, useProfile, validateNickname } from '@/features/profile'

/** Edits the nickname chosen on first launch. */
export function NicknameForm({ onSaved }: { onSaved: () => void }) {
  const nickname = useProfile((s) => s.nickname)
  const setNickname = useProfile((s) => s.setNickname)
  const [value, setValue] = useState(nickname)
  const error = validateNickname(value)

  function submit(e: FormEvent) {
    e.preventDefault()
    if (error) return
    setNickname(value)
    onSaved()
  }

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      <div className="grid gap-1.5">
        <Label htmlFor="settings-nickname">Nickname</Label>
        <Input
          id="settings-nickname"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={!!error}
          maxLength={NICKNAME_MAX}
          autoComplete="nickname"
          enterKeyHint="done"
          className="h-11 text-base"
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
      <Button
        type="submit"
        disabled={!!error || value.trim() === nickname}
        className="h-11 w-full rounded-full bg-gradient-to-b from-[#ffc83d] to-[#e09b0c] text-base font-bold text-[#1b1203] hover:brightness-110"
      >
        Lưu
      </Button>
    </form>
  )
}

/** Confirms deleting the account (every bit of data saved on this device). */
export function DeleteAccountConfirm({ onCancel }: { onCancel: () => void }) {
  const nickname = useProfile((s) => s.nickname)
  return (
    <div className="grid gap-4">
      <div className="flex gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm">
        <TriangleAlert className="mt-0.5 size-5 shrink-0 text-destructive" />
        <div className="space-y-1.5">
          <p className="font-semibold">Xóa tài khoản “{nickname}”?</p>
          <p className="text-muted-foreground">
            Toàn bộ dữ liệu trên thiết bị này sẽ bị xóa vĩnh viễn: nickname, lịch sử ván đấu, điểm và lịch sử câu đố, câu đố tự tạo, bàn
            phân tích và các cài đặt. Không thể khôi phục.
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" className="h-11 rounded-full text-base" onClick={onCancel} autoFocus>
          Hủy
        </Button>
        <Button variant="destructive" className="h-11 rounded-full text-base" onClick={deleteAccount}>
          Xóa vĩnh viễn
        </Button>
      </div>
    </div>
  )
}
