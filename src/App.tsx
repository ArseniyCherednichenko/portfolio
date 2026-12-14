import { lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
// Home is eager — it's the landing page, so it ships in the initial bundle and
// never shows a route-loading flash. Every other page (the Playground alone
// pulls in most of the experiment components) is code-split into its own chunk
// and streamed in on navigation, so first paint stays lean. The Suspense
// boundary that catches these lives in Layout.
import Home from './pages/Home'
const Start = lazy(() => import('./pages/Start'))
const About = lazy(() => import('./pages/About'))
const Work = lazy(() => import('./pages/Work'))
const Range = lazy(() => import('./pages/Range'))
const RangeDetail = lazy(() => import('./pages/RangeDetail'))
const Playground = lazy(() => import('./pages/Playground'))
const Collections = lazy(() => import('./pages/Collections'))
const Studio = lazy(() => import('./pages/Studio'))
const Reel = lazy(() => import('./pages/Reel'))
const Writing = lazy(() => import('./pages/Writing'))
const WritingDetail = lazy(() => import('./pages/WritingDetail'))
const Reading = lazy(() => import('./pages/Reading'))
const Now = lazy(() => import('./pages/Now'))
const Uses = lazy(() => import('./pages/Uses'))
const Toolkit = lazy(() => import('./pages/Toolkit'))
const WorkDetail = lazy(() => import('./pages/WorkDetail'))
const Contact = lazy(() => import('./pages/Contact'))
const Colophon = lazy(() => import('./pages/Colophon'))
const Answers = lazy(() => import('./pages/Answers'))
const Craft = lazy(() => import('./pages/Craft'))
const Design = lazy(() => import('./pages/Design'))
const Specimen = lazy(() => import('./pages/Specimen'))
const Resume = lazy(() => import('./pages/Resume'))
const Bio = lazy(() => import('./pages/Bio'))
const TerminalPage = lazy(() => import('./pages/Terminal'))
const Changelog = lazy(() => import('./pages/Changelog'))
const Thanks = lazy(() => import('./pages/Thanks'))
const Contents = lazy(() => import('./pages/Contents'))
const Library = lazy(() => import('./pages/Library'))
const Atlas = lazy(() => import('./pages/Atlas'))
const Numbers = lazy(() => import('./pages/Numbers'))
const Principles = lazy(() => import('./pages/Principles'))
const Taste = lazy(() => import('./pages/Taste'))
const Wander = lazy(() => import('./pages/Wander'))
const Keys = lazy(() => import('./pages/Keys'))
const Berlin = lazy(() => import('./pages/Berlin'))
const Journey = lazy(() => import('./pages/Journey'))
const Status = lazy(() => import('./pages/Status'))
const States = lazy(() => import('./pages/States'))
const Stack = lazy(() => import('./pages/Stack'))
const Process = lazy(() => import('./pages/Process'))
const Anatomy = lazy(() => import('./pages/Anatomy'))
const Decisions = lazy(() => import('./pages/Decisions'))
const Arcade = lazy(() => import('./pages/Arcade'))
const NotFound = lazy(() => import('./pages/NotFound'))

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="start" element={<Start />} />
        <Route path="about" element={<About />} />
        <Route path="work" element={<Work />} />
        <Route path="range" element={<Range />} />
        <Route path="range/:id" element={<RangeDetail />} />
        <Route path="playground" element={<Playground />} />
        <Route path="collections" element={<Collections />} />
        <Route path="studio" element={<Studio />} />
        <Route path="reel" element={<Reel />} />
        <Route path="writing" element={<Writing />} />
        <Route path="writing/:slug" element={<WritingDetail />} />
        <Route path="reading" element={<Reading />} />
        <Route path="now" element={<Now />} />
        <Route path="uses" element={<Uses />} />
        <Route path="toolkit" element={<Toolkit />} />
        <Route path="work/:slug" element={<WorkDetail />} />
        <Route path="contact" element={<Contact />} />
        <Route path="colophon" element={<Colophon />} />
        <Route path="answers" element={<Answers />} />
        <Route path="craft" element={<Craft />} />
        <Route path="design" element={<Design />} />
        <Route path="specimen" element={<Specimen />} />
        <Route path="resume" element={<Resume />} />
        <Route path="bio" element={<Bio />} />
        <Route path="terminal" element={<TerminalPage />} />
        <Route path="changelog" element={<Changelog />} />
        <Route path="thanks" element={<Thanks />} />
        <Route path="contents" element={<Contents />} />
        <Route path="library" element={<Library />} />
        <Route path="atlas" element={<Atlas />} />
        <Route path="numbers" element={<Numbers />} />
        <Route path="principles" element={<Principles />} />
        <Route path="taste" element={<Taste />} />
        <Route path="wander" element={<Wander />} />
        <Route path="keyboard" element={<Keys />} />
        <Route path="berlin" element={<Berlin />} />
        <Route path="journey" element={<Journey />} />
        <Route path="status" element={<Status />} />
        <Route path="states" element={<States />} />
        <Route path="stack" element={<Stack />} />
        <Route path="process" element={<Process />} />
        <Route path="anatomy" element={<Anatomy />} />
        <Route path="decisions" element={<Decisions />} />
        <Route path="arcade" element={<Arcade />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
