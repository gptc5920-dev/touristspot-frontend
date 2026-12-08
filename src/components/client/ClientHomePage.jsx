import { destinationCategories } from '../../lib/destinationCategories'
import DestinationCategoryTags from '../common/DestinationCategoryTags'
import WeatherPanel from '../common/WeatherPanel'
import DestinationDetailsDialog from '../recommendations/DestinationDetailsDialog'
import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight, BadgeCheck, CalendarDays, Compass, ChevronLeft, ChevronRight, MapPin, MapPinned,
  MessageCircle, Navigation, Pause, Play, Plus, Route, SlidersHorizontal, Sparkles,
  Star, WandSparkles,
} from '../../fontawesome-icons'
import { peso } from '../../lib/app'
import { useSiteSettings } from '../../contexts/siteSettingsState'
import landingWaterfall from '../../assets/landing-waterfall.webp'
import landingWaterfallSmall from '../../assets/landing-waterfall-small.webp'

function DestinationThumbnail({ destination, className = '', iconSize = 19, decorative = false, loading = 'lazy', placeholderLabel = '' }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [destination.image_url])
  return destination.image_url && !failed
    ? <img loading={loading} decoding="async" src={destination.image_url} alt={decorative ? '' : destination.name} onError={() => setFailed(true)} />
    : <span className={className} role={decorative ? undefined : 'img'} aria-label={decorative ? undefined : `Photo unavailable for ${destination.name}`}><MapPin size={iconSize} aria-hidden="true" />{placeholderLabel && <small aria-hidden="true">{placeholderLabel}</small>}</span>
}

export default function ClientHomePage({ destinations, loading, error, onRetry, onPlan, onDiscover, onFeedback }) {
  const { settings } = useSiteSettings()
  const topDestinations = useMemo(() => [...destinations]
    .sort((first, second) => {
      const ratingDifference = Number(second.average_rating || 0) - Number(first.average_rating || 0)
      if (ratingDifference) return ratingDifference
      const reviewDifference = Number(second.review_count || 0) - Number(first.review_count || 0)
      if (reviewDifference) return reviewDifference
      return first.name.localeCompare(second.name)
    })
    .slice(0, 3), [destinations])
  const [activeSlide, setActiveSlide] = useState(0)
  const [details, setDetails] = useState(null)
  const [carouselPaused, setCarouselPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  const featured = topDestinations[activeSlide]
  const [heroImageFailed, setHeroImageFailed] = useState(false)
  const previewDestinations = topDestinations
  const categoryCount = new Set(destinations.flatMap(destinationCategories)).size
  const freeDestinationCount = destinations.filter((destination) => Number(destination.entrance_fee || 0) === 0).length

  useEffect(() => {
    if (topDestinations.length < 2 || carouselPaused || reducedMotion) return undefined
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % topDestinations.length)
    }, 6500)
    return () => window.clearInterval(timer)
  }, [carouselPaused, reducedMotion, topDestinations.length])

  useEffect(() => {
    if (activeSlide >= topDestinations.length) setActiveSlide(0)
  }, [activeSlide, topDestinations.length])

  useEffect(() => setHeroImageFailed(false), [featured?.image_url])

  function moveCarousel(direction) {
    if (topDestinations.length < 2) return
    setCarouselPaused(true)
    setActiveSlide((current) => (current + direction + topDestinations.length) % topDestinations.length)
  }

  return <main className="client-home">
    <div className="home-hero-shell"><section className="home-hero">
      <div className="home-hero-copy">
        <span className="home-kicker"><BadgeCheck size={15} /> Verified tourism data</span>
        <h1>{settings.tagline}</h1>
        <p>Build a practical itinerary around curated, verified destinations, personalized to your budget and preferred pace.</p>
        <div className="home-hero-stats" aria-label="Travel Osmena overview"><div><strong>{destinations.length || '—'}</strong><span>Verified destinations</span></div><div><strong>{categoryCount || '—'}</strong><span>Travel categories</span></div><div><strong>{freeDestinationCount}</strong><span>Free entrances</span></div></div>
        <div className="home-hero-actions"><button type="button" className="home-primary-action" onClick={() => onPlan()}><WandSparkles size={18} /> Build my itinerary <ArrowRight size={17} /></button><button type="button" className="home-secondary-action" onClick={onDiscover}><Compass size={17} /> Explore destinations</button></div>
      </div>
      <div className="home-visual-stage"><div className="home-hero-visual" role="region" aria-roledescription="carousel" aria-label="Featured destinations" >
        <img className="home-carousel-image" src={landingWaterfall} srcSet={`${landingWaterfallSmall} 640w, ${landingWaterfall} 1280w`} sizes="(max-width: 760px) 100vw, 50vw" alt="" fetchPriority="high" />
        {featured?.image_url && !heroImageFailed && <img key={featured.id} className="home-carousel-image" src={featured.image_url} alt={featured.name} onError={() => setHeroImageFailed(true)} />}
        <div className="home-visual-shade" />
        <button type="button" className="home-featured-card" onClick={onDiscover}>Explore Verified Destinations <ArrowRight size={16} /></button>
        <div className="home-ai-badge"><Sparkles size={16} /><span><strong>Trips tailored to your interests</strong><small>Personalized to your trip</small></span></div>
        {topDestinations.length > 1 && <div className="home-carousel-controls">
          <button type="button" onClick={() => moveCarousel(-1)} aria-label="Show previous top destination"><ChevronLeft size={17} /></button>
          <button type="button" disabled={reducedMotion} onClick={() => setCarouselPaused((current) => !current)} aria-label={reducedMotion ? 'Automatic rotation disabled by reduced motion preference' : carouselPaused ? 'Play destination carousel' : 'Pause destination carousel'}>{carouselPaused || reducedMotion ? <Play size={15} /> : <Pause size={15} />}</button>
          <button type="button" onClick={() => moveCarousel(1)} aria-label="Show next top destination"><ChevronRight size={17} /></button>
          <div className="home-carousel-dots" role="group" aria-label="Choose a top destination">{topDestinations.map((destination, index) => <button key={destination.id} type="button" className={activeSlide === index ? 'active' : ''} aria-current={activeSlide === index ? 'true' : undefined} aria-label={`Show ${destination.name}`} onClick={() => { setActiveSlide(index); setCarouselPaused(true) }} />)}</div>
        </div>}
      </div>
      {topDestinations.map((destination, index) => <button type="button" key={destination.id} className={`home-floating-destination home-floating-destination-${index + 1}`} onClick={() => onPlan(destination.id)} aria-label={`Plan a visit to ${destination.name}`}>
        <DestinationThumbnail destination={destination} className="home-floating-placeholder" decorative loading="eager" />
        <span className="home-floating-copy"><strong>{destination.name}</strong><small><Star size={11} fill="currentColor" /> {destination.average_rating || 'New'}{destination.average_rating ? ' / 5' : ''}</small></span>
      </button>)}
      </div>
    </section></div>

    <section className="home-trust-strip" aria-label="Planning benefits">
      <div><BadgeCheck size={20} /><span><strong>Tourism-office verified</strong><small>Plan from maintained local records</small></span></div>
      <div><Route size={20} /><span><strong>Practical day routes</strong><small>Times, travel, and entrance fees together</small></span></div>
      <div><Star size={20} /><span><strong>Traveler-powered</strong><small>Community ratings and useful comments</small></span></div>
    </section>

    <div className="home-weather"><WeatherPanel showMap /></div>

    <section id="featured-destinations" className="home-section home-destinations">
      <header className="home-section-heading"><div><span className="home-kicker"><MapPinned size={15} /> Discover locally</span><h2>Places worth adding to your day</h2><p>Explore active, verified destinations before adding them to your personalized itinerary.</p></div><button type="button" className="home-text-action" onClick={onDiscover}><span>View all destinations</span><ArrowRight size={16} /></button></header>
      <div className="home-destination-grid">
        {loading ? [1, 2, 3].map((item) => <div key={item} className="home-destination-skeleton" />) : error ? <div className="home-empty-destinations" role="alert"><strong>Unable to load destinations</strong><p>Please try again to see verified places.</p><button type="button" className="home-primary-action" onClick={onRetry}>Retry</button></div> : previewDestinations.length ? previewDestinations.map((destination) => <article key={destination.id} className="home-destination-card">
          <div className="home-destination-image"><DestinationThumbnail destination={destination} iconSize={28} placeholderLabel="Photo unavailable" /></div>
          <div className="home-destination-content">
            <DestinationCategoryTags destination={destination} />
            <div className="home-destination-rating"><Star size={14} aria-hidden="true" /><span>{destination.average_rating ?? 'New'}</span><small>{destination.review_count ? `${destination.review_count} review${destination.review_count === 1 ? '' : 's'}` : 'No reviews yet'}</small></div>
            <h3><button type="button" className="home-destination-details" onClick={() => setDetails(destination)} aria-label={`View details for ${destination.name}`}>{destination.name}</button></h3>
            <p>{destination.description}</p>
            <span className="home-destination-address"><MapPin size={14} aria-hidden="true" /><span>{destination.area || destination.address || 'Location not listed'}</span></span>
            <footer>
              <span className="home-destination-fee"><small>Entrance fee</small><strong>{destination.entrance_fee == null ? 'Not listed' : Number(destination.entrance_fee) === 0 ? 'Free' : peso.format(Number(destination.entrance_fee))}</strong></span>
              <div className="home-destination-actions">
                <button type="button" className="home-destination-reviews" aria-label={`Read reviews for ${destination.name}`} onClick={() => onFeedback(destination)}><MessageCircle size={16} aria-hidden="true" /> Reviews</button>
                <button type="button" className="home-destination-plan" aria-label={`Add ${destination.name} to planner`} onClick={() => onPlan(destination.id)}><Plus size={16} aria-hidden="true" /> Add to planner</button>
              </div>
            </footer>
          </div>
        </article>) : <div className="home-empty-destinations"><MapPinned size={30} /><strong>Destinations are being prepared</strong><p>Verified places will appear here when the tourism team publishes them.</p></div>}
      </div>
    </section>

    <section className="home-section home-how-it-works">
      <header className="home-section-heading centered"><div><span className="home-kicker"><SlidersHorizontal size={15} /> Simple planning</span><h2>From preferences to a complete day</h2><p>Three quick steps turn your travel choices into a useful local route.</p></div></header>
      <ol className="home-steps">
        <li><article><div className="home-step-top"><span className="home-step-icon"><CalendarDays size={21} aria-hidden="true" /></span><span className="home-step-number">Step 01</span></div><h3>Set your trip</h3><p>Choose your date, starting point, available hours, and group size.</p></article></li>
        <li><article><div className="home-step-top"><span className="home-step-icon"><Sparkles size={21} aria-hidden="true" /></span><span className="home-step-number">Step 02</span></div><h3>Tell us what matters</h3><p>Add interests, budget, accessibility needs, pace, and transportation.</p></article></li>
        <li><article><div className="home-step-top"><span className="home-step-icon"><Route size={21} aria-hidden="true" /></span><span className="home-step-number">Step 03</span></div><h3>Follow your route</h3><p>Receive a timed itinerary with verified stops, costs, and alternatives.</p></article></li>
      </ol>
    </section>

    <section className="home-cta"><div><span className="home-kicker"><Navigation size={15} /> Ready when you are</span><h2>Make your next day out feel effortless.</h2><p>Start with your preferences and let {settings.site_name} organize the details.</p></div><button type="button" className="home-primary-action" onClick={() => onPlan()}><WandSparkles size={18} /> Start planning <ArrowRight size={17} /></button></section>

    {details && <DestinationDetailsDialog destination={details} onClose={() => setDetails(null)} onAdd={(destination) => { setDetails(null); onPlan(destination.id) }} />}
    <footer className="client-home-footer"><a href="/" className="brand"><span className="brand-mark">{settings.logo_url ? <img className="h-full w-full object-contain" src={settings.logo_url} alt="" /> : <Navigation size={19} />}</span><span>{settings.site_name}</span></a><p>Verified local information from {settings.organization_name} for thoughtful travel in {settings.municipality_name}.</p>{(settings.support_email || settings.support_phone) && <p>{settings.support_email}{settings.support_email && settings.support_phone ? ' · ' : ''}{settings.support_phone}</p>}<span>Plan responsibly. Confirm advisories before traveling.</span></footer>
  </main>
}
