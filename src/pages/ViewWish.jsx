import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'motion/react'
import Confetti from 'react-confetti'
import { Gift, Cake, Heart } from 'lucide-react'
import { supabase } from '../lib/supabase.js'

function useWindowSize() {
  const [s, setS] = useState({ w: window.innerWidth, h: window.innerHeight })
  useEffect(() => {
    const f = () => setS({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  return s
}

function calcAge(dob) {
  const d = new Date(dob)
  const now = new Date()
  let age = now.getFullYear() - d.getFullYear()
  const m = now.getMonth() - d.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--
  return age
}

export default function ViewWish() {
  const { id } = useParams()
  const { w, h } = useWindowSize()
  const [wish, setWish] = useState(null)
  const [notFound, setNotFound] = useState(false)
  const [opened, setOpened] = useState(false)

  useEffect(() => {
    supabase
      .from('wishes')
      .select('*')
      .eq('id', id)
      .single()
      .then(({ data, error }) => {
        if (error || !data) setNotFound(true)
        else setWish(data)
      })
  }, [id])

  if (notFound)
    return <div className="min-h-screen flex items-center justify-center text-lg">This wish link doesn't exist 😢</div>
  if (!wish)
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>

  const age = calcAge(wish.dob)

  return (
    <div className="min-h-screen flex items-center justify-center p-4 overflow-hidden">
      {opened && <Confetti width={w} height={h} numberOfPieces={250} recycle={true} />}

      <AnimatePresence mode="wait">
        {!opened ? (
          <motion.div
            key="gift"
            exit={{ scale: 0, opacity: 0 }}
            className="text-center"
          >
            <p className="font-script text-2xl text-pink-600 mb-6">
              {wish.wisher_name} has a surprise for you…
            </p>
            <motion.button
              onClick={() => setOpened(true)}
              animate={{ y: [0, -15, 0], rotate: [0, -5, 5, 0] }}
              transition={{ repeat: Infinity, duration: 1.6 }}
              whileHover={{ scale: 1.1 }}
              className="text-pink-500"
              aria-label="Open gift"
            >
              <Gift size={120} />
            </motion.button>
            <p className="mt-4 text-sm text-fuchsia-900/70">Tap the gift to open 🎁</p>
          </motion.div>
        ) : (
          <motion.div
            key="card"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', duration: 1 }}
            className="relative w-full max-w-md rounded-3xl bg-white/80 backdrop-blur p-8 text-center shadow-2xl"
          >
            <motion.div animate={{ rotate: [0, -8, 8, 0] }} transition={{ repeat: Infinity, duration: 2.5 }}>
              <Cake className="mx-auto text-pink-500" size={56} />
            </motion.div>

            <motion.h1
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="font-script text-4xl text-pink-600 mt-3"
            >
              Happy Birthday!
            </motion.h1>

            <motion.h2
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="text-2xl font-semibold mt-2"
            >
              {wish.receiver_name}
            </motion.h2>

            {age > 0 && age < 120 && (
              <motion.p
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 1.1, type: 'spring' }}
                className="inline-block mt-3 rounded-full bg-pink-100 px-4 py-1 text-sm"
              >
                🎈 Celebrating {age} wonderful years 🎈
              </motion.p>
            )}

            {wish.photo_url && (
              <motion.img
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 1.3 }}
                src={wish.photo_url}
                alt="Birthday"
                className="mx-auto mt-5 h-40 w-40 rounded-full object-cover border-4 border-pink-300"
              />
            )}

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.6 }}
              className="mt-5 text-fuchsia-950 whitespace-pre-wrap"
            >
              {wish.message}
            </motion.p>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 2.1 }}
              className="mt-6 flex items-center justify-center gap-2 font-script text-pink-600"
            >
              <Heart size={16} className="fill-pink-500" /> With love, {wish.wisher_name}
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}