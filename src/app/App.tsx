import { RouterProvider } from 'react-router'
import { NicknameGate } from '@/features/profile'
import { router } from './router'

export default function App() {
  return (
    <NicknameGate>
      <RouterProvider router={router} />
    </NicknameGate>
  )
}
