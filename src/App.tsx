import { useEffect, useState, useMemo } from 'react'
import { useAudio } from './audio/useAudio'
import { Visualizer } from './visualizers/Visualizer'
import './App.css'

const CANVAS_WIDTH = 640
const CANVAS_HEIGHT = 480
const BACKGROUND_COLOR = '#000'

function App() {
  const [fftSize] = useState(2048)
  const [smoothing] = useState(0.5)
  const [minDecibels] = useState(-100)
  const [maxDecibels] = useState(-30)

  const [echoCancellation] = useState(false)
  const [noiseSuppression] = useState(false)
  const [autoGainControl] = useState(true)

  const analyserOptions = useMemo<AnalyserOptions>(
    () => ({
      fftSize,
      smoothingTimeConstant: smoothing,
      minDecibels,
      maxDecibels,
    }),
    [fftSize, smoothing, minDecibels, maxDecibels]
  )

  const audioOptions = useMemo<MediaTrackConstraints>(
    () => ({
      echoCancellation,
      noiseSuppression,
      autoGainControl,
    }),
    [echoCancellation, noiseSuppression, autoGainControl]
  )

  const { frequencyData, timeDomainData, isActive, start } = useAudio({
    analyser: analyserOptions,
    audio: audioOptions,
  })

  useEffect(() => {
    start()
  }, [start])

  return (
    <div className="app" style={{ backgroundColor: BACKGROUND_COLOR }}>
      <h1
        style={{
          color: 'white',
          textAlign: 'center',
          fontFamily: 'sans-serif',
          fontSize: '20px',
          marginBottom: '12px',
          letterSpacing: '0.08em',
        }}
      >
        VOICE POWERED RONALDO
      </h1>

      <div
        className="visualizer-container"
        style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT }}
      >
        <Visualizer
          frequencyData={frequencyData}
          timeDomainData={timeDomainData}
          isActive={isActive}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
        />
      </div>
    </div>
  )
}

export default App