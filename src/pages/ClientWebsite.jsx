import { useEffect, useState } from 'react'
import { BadgeCheck, Building2, HardHat, Landmark, Mail, MapPin, Phone, ShieldCheck, Sparkles } from 'lucide-react'
import heroImage from '../assets/construction.jpg'
import { listPublishedProjects } from '../data/projects.js'
import './client-website.css'

const highlights = [
  { value: '30+', label: 'Years of Field Experience' },
  { value: '120+', label: 'Pile Foundation Projects' },
  { value: '100%', label: 'Quality Focused Execution' },
]

const services = [
  {
    icon: HardHat,
    title: 'Tractor-Mounted DMC Piling',
    text: 'Advanced direct mud circulation piling operations for varied soil conditions and project needs.',
  },
  {
    icon: Landmark,
    title: 'Winch Tripod Piling',
    text: 'Reliable tripod piling solutions for sites that need controlled and accurate foundation work.',
  },
  {
    icon: Landmark,
    title: 'Concrete and Reinforcement Work',
    text: 'Complete concrete pouring and steel reinforcement services for durable and dependable foundations.',
  },
  {
    icon: Building2,
    title: 'Reinforcement Cage Fabrication',
    text: 'Cage fabrication and installation with proper cutting, bending, tying, and final placement.',
  },
  {
    icon: Building2,
    title: 'Complete Pile Foundation Package',
    text: 'From drilling to final reinforcement and concrete capping, we deliver end-to-end execution.',
  },
]

const commitmentText = 'At Prabath Pile Foundations, we believe every strong structure begins with a strong foundation. With three decades of experience and dedicated workmanship, we deliver dependable foundation solutions that clients can trust.'

const process = [
  'Site survey and feasibility assessment',
  'Suitable piling method selection based on soil and scope',
  'Reinforcement and concrete execution with quality checks',
  'Milestone-based progress updates with photo and video evidence',
  'Safe completion, testing, and timely handover',
]

const reasons = [
  'Over 30 years of practical pile foundation experience',
  'Specialized expertise in tractor-mounted DMC piling',
  'Reliable winch tripod piling execution',
  'End-to-end reinforcement, concrete, and capping support',
  'Commitment to quality, safety, and dependable timelines',
]

export default function ClientWebsite() {
  const [projects, setProjects] = useState([])
  const [projectsError, setProjectsError] = useState('')

  useEffect(() => {
    let active = true
    listPublishedProjects()
      .then(projectRows => {
        if (!active) return
        setProjects(projectRows)
      })
      .catch(loadError => {
        if (active) setProjectsError(loadError.message)
      })

    return () => { active = false }
  }, [])

  return (
    <div className="client-site">
      <header className="client-topbar">
        <a href="/" className="client-brand" aria-label="Prabath Pile Foundations home">
          <span className="client-brand-mark">PPF</span>
          <span>
            <strong>Prabath Pile Foundations</strong>
            <small>Construction built on trust and precision</small>
          </span>
        </a>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy reveal">
            <p className="hero-kicker"><Sparkles size={15} />Prabath Pile Foundations</p>
            <h1>Complete pile foundation solutions for industrial, commercial, and civil projects.</h1>
            <p>
              We provide professional English and Tamil communication, site-focused execution,
              and transparent progress updates to ensure every client understands each stage of work.
            </p>
            <p className="hero-note">PRABATH PILE FOUNDATIONS - Your Trusted Foundation Partner.</p>
          </div>
          <div className="hero-visual reveal reveal-delay">
            <img src={heroImage} alt="Construction team at site" />
            <div className="floating-chip">Live project photos and videos updated from admin portal</div>
          </div>
        </section>

        <section className="commitment-section reveal">
          <div className="commitment-card">
            <p className="section-mini">Our Commitment</p>
            <p>{commitmentText}</p>
          </div>
          <div className="trust-column">
            <p className="section-mini">Why Clients Choose Us</p>
            <ul>
              {reasons.map(point => <li key={point}><BadgeCheck size={16} />{point}</li>)}
            </ul>
          </div>
        </section>

        <section className="stats-strip" aria-label="Company highlights">
          {highlights.map(item => (
            <article key={item.label} className="stat-block reveal">
              <h3>{item.value}</h3>
              <p>{item.label}</p>
            </article>
          ))}
        </section>

        <section className="services">
          <header className="section-head reveal">
            <p>Our services</p>
            <h2>Professional foundation services we execute</h2>
          </header>
          <div className="service-grid">
            {services.map(({ icon: Icon, title, text }) => (
              <article key={title} className="service-card reveal">
                <span className="service-icon"><Icon size={18} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="process-grid">
          <div className="process-copy reveal">
            <p>Execution method</p>
            <h2>How we deliver strong and dependable foundations</h2>
            <p className="muted-copy">
              Our team follows a practical field workflow from initial survey to final handover,
              with strict checks on safety, materials, and workmanship quality.
            </p>
            <div className="trust-note">
              <ShieldCheck size={17} />Safety, compliance, and quality are embedded into our daily process.
            </div>
          </div>
          <ol className="process-list">
            {process.map(step => <li key={step} className="reveal">{step}</li>)}
          </ol>
        </section>

        <section className="showcase-section">
          <header className="section-head reveal">
            <p>Project showcase</p>
            <h2>Latest project photos, videos, and updates</h2>
          </header>
          {projectsError && <p className="client-error">Unable to load project showcase: {projectsError}</p>}
          {!projectsError && projects.length === 0 && <p className="showcase-empty">No project media published yet. New project updates will appear here.</p>}
          <div className="showcase-grid">
            {projects.map(project => {
              const galleryUrls = [project.media_url, ...(Array.isArray(project.additional_media_urls) ? project.additional_media_urls : [])].filter(Boolean)
              return (
                <article className="showcase-card reveal" key={project.id}>
                  <div className="showcase-media">
                    {project.media_type === 'video'
                      ? <video src={project.media_url} controls preload="metadata" />
                      : <img src={project.media_url} alt={project.title} loading="lazy" />}
                  </div>
                  {project.media_type === 'image' && galleryUrls.length > 1 && <div className="showcase-gallery">{galleryUrls.slice(1).map((url, index) => <img key={`${project.id}-gallery-${index + 1}`} src={url} alt={`${project.title} gallery ${index + 2}`} loading="lazy" />)}</div>}
                  <div className="showcase-body">
                    <div className="showcase-meta">
                      <span>{project.media_type.toUpperCase()}</span>
                      <span>{galleryUrls.length} media</span>
                      <span>{project.completed_on ? `Updated ${new Date(project.completed_on).toLocaleDateString('en-IN')}` : 'Project Update'}</span>
                    </div>
                    <h3>{project.title}</h3>
                    {project.summary && <p>{project.summary}</p>}
                    {project.details && <p className="showcase-details">{project.details}</p>}
                    {project.completed_on && <small>Updated on {new Date(project.completed_on).toLocaleDateString('en-IN')}</small>}
                  </div>
                </article>
              )
            })}
          </div>
        </section>

        <section className="contact-section reveal">
          <header className="section-head">
            <p>Contact information</p>
            <h2>Reach Prabath Pile Foundations</h2>
          </header>
          <div className="contact-grid">
            <article>
              <h3><Phone size={16} />Call us</h3>
              <p><a href="tel:+919344095337">+91 93440 95337</a></p>
              <p><a href="tel:+919600220134">+91 96002 20134</a></p>
            </article>
            <article>
              <h3><Mail size={16} />Email</h3>
              <p><a href="mailto:prabathpile@gmail.com">prabathpile@gmail.com</a></p>
              <p>Response support for project discussions and quotations.</p>
            </article>
            <article>
              <h3><MapPin size={16} />Office address</h3>
              <p>No. 3, New Colony, Tirunelveli - 627 358</p>
              <p>GSTIN: 33CJRPP3407N2ZO</p>
            </article>
          </div>
        </section>

        <section className="final-cta reveal">
          <h2>Looking for a trusted pile foundation team?</h2>
          <p>Share your site requirement with us. We will suggest the right piling method and execution plan for your project conditions.</p>
        </section>
      </main>
    </div>
  )
}
