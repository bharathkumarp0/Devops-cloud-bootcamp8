import './premium-home.css'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import DemoPreview from './components/DemoPreview'
import Footer from './components/Footer'
import Overlays from './components/Overlays'
import { Curriculum, Technologies, Project, Benefits, Instructor, Pricing, FAQ } from './components/Sections'

export default function App() {
  return (
    <>
      <a href="#curriculum" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2">Skip to content</a>
      <div className="premium-home">
      <Navbar />
      <main><Hero /><Curriculum /><DemoPreview /><Technologies /><Project /><Benefits /><Instructor /><Pricing /><FAQ /></main>
      <Footer />
      </div>
      <Overlays />
    </>
  )
}
