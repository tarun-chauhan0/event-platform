
import { useEffect, useState } from 'react'
import './App.css'

const API_URL = 'http://localhost:5000/api'

const emptyEvent = {
  title: '',
  description: '',
  date: '',
  location: '',
  category: 'Technology',
  image: ''
}

function App() {
  const [events, setEvents] = useState([])
  const [myEvents, setMyEvents] = useState([])

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user')) || null
    } catch {
      return null
    }
  })

  const [token, setToken] = useState(() => localStorage.getItem('token') || '')

  const [authMode, setAuthMode] = useState('login')
  const [authData, setAuthData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: ''
  })

  const [eventData, setEventData] = useState(emptyEvent)
  const [editingId, setEditingId] = useState(null)
  const [showEventForm, setShowEventForm] = useState(false)

  const [loading, setLoading] = useState(true)
  const [dashboardLoading, setDashboardLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    fetchEvents()

    if (token) {
      fetchMyEvents(token)
    }
  }, [])

  // Fetch all public events
  async function fetchEvents() {
    try {
      setLoading(true)

      const response = await fetch(`${API_URL}/events`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not load events')
      }

      setEvents(data.events || [])
    } catch (err) {
      setError(err.message || 'Unable to connect to backend')
    } finally {
      setLoading(false)
    }
  }

  // Fetch events created by logged-in user
  async function fetchMyEvents(authToken = token) {
    if (!authToken) return

    try {
      setDashboardLoading(true)

      const response = await fetch(`${API_URL}/events/my-events`, {
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not load your events')
      }

      setMyEvents(data.events || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setDashboardLoading(false)
    }
  }

  function handleAuthChange(e) {
    setAuthData({
      ...authData,
      [e.target.name]: e.target.value
    })
  }

  // Register and Login
  async function handleAuthSubmit(e) {
    e.preventDefault()
    setError('')
    setMessage('')

    const endpoint = authMode === 'login' ? 'login' : 'register'

    try {
      const response = await fetch(`${API_URL}/auth/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(authData)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Authentication failed')
      }

      if (authMode === 'register') {
        setMessage('Registration successful! Please log in.')
        setAuthMode('login')

        setAuthData({
          firstName: '',
          lastName: '',
          email: authData.email,
          password: ''
        })

        return
      }

      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify(data.user))

      setToken(data.token)
      setUser(data.user)

      setAuthData({
        firstName: '',
        lastName: '',
        email: '',
        password: ''
      })

      setMessage('Login successful!')

      await fetchMyEvents(data.token)
    } catch (err) {
      setError(err.message)
    }
  }

  // Logout
  function logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')

    setToken('')
    setUser(null)
    setMyEvents([])

    setMessage('You have logged out.')
    setError('')

    closeEventForm()
  }

  function handleEventChange(e) {
    setEventData({
      ...eventData,
      [e.target.name]: e.target.value
    })
  }

  // Open create event form
  function openCreateForm() {
    setEventData(emptyEvent)
    setEditingId(null)
    setShowEventForm(true)
    setError('')
    setMessage('')

    setTimeout(() => {
      document.getElementById('event-form')?.scrollIntoView({
        behavior: 'smooth'
      })
    }, 100)
  }

  // Open edit event form
  function openEditForm(event) {
    setEventData({
      title: event.title || '',
      description: event.description || '',
      date: event.date
        ? new Date(event.date).toISOString().slice(0, 16)
        : '',
      location: event.location || '',
      category: event.category || 'Technology',
      image: event.image || ''
    })

    setEditingId(event._id)
    setShowEventForm(true)
    setError('')
    setMessage('')

    setTimeout(() => {
      document.getElementById('event-form')?.scrollIntoView({
        behavior: 'smooth'
      })
    }, 100)
  }

  function closeEventForm() {
    setShowEventForm(false)
    setEditingId(null)
    setEventData(emptyEvent)
  }

  // Create or update event
  async function handleEventSubmit(e) {
    e.preventDefault()

    setError('')
    setMessage('')

    if (!token) {
      setError('Please log in before creating an event.')
      return
    }

    try {
      const url = editingId
        ? `${API_URL}/events/${editingId}`
        : `${API_URL}/events`

      const response = await fetch(url, {
        method: editingId ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ...eventData,
          date: new Date(eventData.date).toISOString()
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not save event')
      }

      setMessage(
        editingId
          ? 'Event updated successfully!'
          : 'Event created successfully!'
      )

      closeEventForm()

      await Promise.all([
        fetchEvents(),
        fetchMyEvents(token)
      ])

    } catch (err) {
      setError(err.message)
    }
  }

  // Delete event
  async function deleteEvent(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this event?'
    )

    if (!confirmed) return

    setError('')
    setMessage('')

    try {
      const response = await fetch(`${API_URL}/events/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not delete event')
      }

      setMessage('Event deleted successfully!')

      await Promise.all([
        fetchEvents(),
        fetchMyEvents(token)
      ])

    } catch (err) {
      setError(err.message)
    }
  }

  function formatDate(date) {
    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
  }

  // Dashboard statistics
  const upcomingEvents = myEvents.filter(
    event => new Date(event.date) >= new Date()
  )

  return (
    <div className="app">

      {/* NAVBAR */}
      <header className="navbar">

        <a href="#home" className="brand">
          <span className="brand-icon">E</span>
          <span>
            Event<span className="brand-highlight">Hub</span>
          </span>
        </a>

        <nav className="nav-links">
          <a href="#home">Home</a>
          <a href="#events">Explore Events</a>

          {user && (
            <a href="#dashboard">Dashboard</a>
          )}
        </nav>

        <div className="nav-actions">

          {user ? (
            <>
              <span className="welcome-user">
                Hi, {user.firstName}
              </span>

              <button className="btn btn-outline" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <a href="#account" className="btn btn-primary">
              Login / Register
            </a>
          )}

        </div>
      </header>

      <main>

        {/* HERO SECTION */}
        <section className="hero" id="home">

          <div className="hero-content">

            <span className="eyebrow">
              DISCOVER · CONNECT · EXPERIENCE
            </span>

            <h1>
              Discover Events.
              <br />
              Create <span>Memories.</span>
            </h1>

            <p>
              Find exciting workshops, technology events and
              unforgettable experiences. Your next great event
              starts here.
            </p>

            <div className="hero-actions">

              <a href="#events" className="btn btn-primary">
                Explore Events →
              </a>

              {user && (
                <button
                  className="btn btn-light"
                  onClick={openCreateForm}
                >
                  + Create Event
                </button>
              )}

            </div>

            <div className="hero-stats">

              <div>
                <strong>{events.length}+</strong>
                <span>Events listed</span>
              </div>

              <div>
                <strong>Easy</strong>
                <span>Event management</span>
              </div>

            </div>

          </div>

          <div className="hero-visual">

            <div className="visual-card visual-card-one">
              <span>✦</span>
              <strong>Make every moment count</strong>
              <small>Discover something new</small>
            </div>

            <div className="visual-card visual-card-two">
              <span className="visual-calendar">📅</span>

              <div>
                <strong>Upcoming events</strong>
                <small>Explore your interests</small>
              </div>
            </div>

            <div className="visual-circle">EH</div>

          </div>

        </section>

        {/* DASHBOARD SECTION */}
        {user && (
          <section className="events-section" id="dashboard">

            <div className="section-heading">

              <div>
                <span className="eyebrow">
                  YOUR EVENT SPACE
                </span>

                <h2>My Dashboard</h2>

                <p>
                  Welcome back, {user.firstName}! Manage your events here.
                </p>
              </div>

              <button
                className="btn btn-primary"
                onClick={openCreateForm}
              >
                + Create Event
              </button>

            </div>

            {/* DASHBOARD STATISTICS */}
            <div className="event-grid">

              <article className="event-card">
                <div className="event-card-content">
                  <span className="event-category">
                    TOTAL EVENTS
                  </span>

                  <h2>{myEvents.length}</h2>

                  <p>Your created events</p>
                </div>
              </article>

              <article className="event-card">
                <div className="event-card-content">
                  <span className="event-category">
                    UPCOMING EVENTS
                  </span>

                  <h2>{upcomingEvents.length}</h2>

                  <p>Events scheduled for the future</p>
                </div>
              </article>

              <article className="event-card">
                <div className="event-card-content">
                  <span className="event-category">
                    PAST EVENTS
                  </span>

                  <h2>{myEvents.length - upcomingEvents.length}</h2>

                  <p>Events that have already passed</p>
                </div>
              </article>

            </div>

            {/* MY EVENTS */}
            <div className="section-heading">
              <div>
                <span className="eyebrow">
                  EVENT MANAGEMENT
                </span>

                <h2>My Events</h2>

                <p>View and manage events created by you.</p>
              </div>
            </div>

            {dashboardLoading ? (
              <div className="empty-state">
                Loading your events...
              </div>
            ) : myEvents.length === 0 ? (
              <div className="empty-state">

                <div className="empty-icon">📅</div>

                <h3>You haven't created any events</h3>

                <p>
                  Create your first event and start sharing it.
                </p>

                <button
                  className="btn btn-primary"
                  onClick={openCreateForm}
                >
                  Create Your First Event
                </button>

              </div>
            ) : (

              <div className="event-grid">

                {myEvents.map(event => (

                  <article className="event-card" key={event._id}>

                    {event.image ? (
                      <img
                        src={event.image}
                        alt={event.title}
                        className="event-image"
                        onError={e => {
                          e.currentTarget.style.display = 'none'
                        }}
                      />
                    ) : (
                      <div className="event-placeholder">
                        <span>✦</span>
                        <strong>{event.category}</strong>
                      </div>
                    )}

                    <div className="event-card-content">

                      <span className="event-category">
                        {event.category}
                      </span>

                      <h3>{event.title}</h3>

                      <p className="event-description">
                        {event.description}
                      </p>

                      <div className="event-info">
                        <span>📅 {formatDate(event.date)}</span>
                        <span>📍 {event.location}</span>
                      </div>

                      <div className="event-actions">

                        <button
                          className="edit-btn"
                          onClick={() => openEditForm(event)}
                        >
                          Edit
                        </button>

                        <button
                          className="delete-btn"
                          onClick={() => deleteEvent(event._id)}
                        >
                          Delete
                        </button>

                      </div>

                    </div>

                  </article>

                ))}

              </div>

            )}

          </section>
        )}

        {/* EXPLORE EVENTS */}
        <section className="events-section" id="events">

          <div className="section-heading">

            <div>
              <span className="eyebrow">
                WHAT'S HAPPENING
              </span>

              <h2>Explore Events</h2>

              <p>Find an event that matches your interests.</p>
            </div>

            {user && (
              <button
                className="btn btn-primary"
                onClick={openCreateForm}
              >
                + Create Event
              </button>
            )}

          </div>

          {message && (
            <div className="alert success">{message}</div>
          )}

          {error && (
            <div className="alert error">{error}</div>
          )}

          {loading ? (
            <div className="empty-state">
              Loading events...
            </div>
          ) : events.length === 0 ? (
            <div className="empty-state">

              <div className="empty-icon">📅</div>

              <h3>No events available yet</h3>

              <p>
                Be the first to create an event and share it with everyone.
              </p>

              {user && (
                <button
                  className="btn btn-primary"
                  onClick={openCreateForm}
                >
                  Create First Event
                </button>
              )}

            </div>
          ) : (

            <div className="event-grid">

              {events.map(event => {

                const eventOwnerId =
                  event.createdBy?._id || event.createdBy

                const currentUserId =
                  user?._id || user?.id

                const isOwner =
                  currentUserId &&
                  String(eventOwnerId) === String(currentUserId)

                return (

                  <article className="event-card" key={event._id}>

                    {event.image ? (
                      <img
                        src={event.image}
                        alt={event.title}
                        className="event-image"
                        onError={e => {
                          e.currentTarget.style.display = 'none'
                        }}
                      />
                    ) : (
                      <div className="event-placeholder">
                        <span>✦</span>
                        <strong>{event.category}</strong>
                      </div>
                    )}

                    <div className="event-card-content">

                      <span className="event-category">
                        {event.category}
                      </span>

                      <h3>{event.title}</h3>

                      <p className="event-description">
                        {event.description}
                      </p>

                      <div className="event-info">
                        <span>📅 {formatDate(event.date)}</span>
                        <span>📍 {event.location}</span>
                      </div>

                      <div className="event-footer">

                        <span className="organizer">
                          By {event.createdBy?.firstName || 'Event organizer'}
                        </span>

                        {token && isOwner && (
                          <div className="event-actions">

                            <button
                              className="edit-btn"
                              onClick={() => openEditForm(event)}
                            >
                              Edit
                            </button>

                            <button
                              className="delete-btn"
                              onClick={() => deleteEvent(event._id)}
                            >
                              Delete
                            </button>

                          </div>
                        )}

                      </div>

                    </div>

                  </article>

                )
              })}

            </div>

          )}

        </section>

        {/* CREATE / EDIT EVENT FORM */}
        {showEventForm && (

          <section className="form-section" id="event-form">

            <div className="form-card">

              <div className="form-heading">

                <div>
                  <span className="eyebrow">
                    EVENT MANAGEMENT
                  </span>

                  <h2>
                    {editingId ? 'Update Event' : 'Create New Event'}
                  </h2>
                </div>

                <button
                  type="button"
                  className="close-btn"
                  onClick={closeEventForm}
                >
                  ✕
                </button>

              </div>

              <form onSubmit={handleEventSubmit}>

                <div className="form-group">
                  <label>Event Title</label>

                  <input
                    type="text"
                    name="title"
                    placeholder="Enter event title"
                    value={eventData.title}
                    onChange={handleEventChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Description</label>

                  <textarea
                    name="description"
                    placeholder="Describe your event"
                    value={eventData.description}
                    onChange={handleEventChange}
                    required
                  />
                </div>

                <div className="form-row">

                  <div className="form-group">
                    <label>Date and Time</label>

                    <input
                      type="datetime-local"
                      name="date"
                      value={eventData.date}
                      onChange={handleEventChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Category</label>

                    <select
                      name="category"
                      value={eventData.category}
                      onChange={handleEventChange}
                    >
                      <option>Technology</option>
                      <option>Business</option>
                      <option>Education</option>
                      <option>Music</option>
                      <option>Sports</option>
                      <option>Other</option>
                    </select>
                  </div>

                </div>

                <div className="form-group">
                  <label>Location</label>

                  <input
                    type="text"
                    name="location"
                    placeholder="Enter event location"
                    value={eventData.location}
                    onChange={handleEventChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Event Image URL (Optional)</label>

                  <input
                    type="url"
                    name="image"
                    placeholder="https://example.com/image.jpg"
                    value={eventData.image}
                    onChange={handleEventChange}
                  />
                </div>

                <div className="form-actions">

                  <button
                    type="button"
                    className="btn btn-light"
                    onClick={closeEventForm}
                  >
                    Cancel
                  </button>

                  <button type="submit" className="btn btn-primary">
                    {editingId ? 'Update Event' : 'Create Event'}
                  </button>

                </div>

              </form>

            </div>

          </section>

        )}

        {/* LOGIN / REGISTER */}
        {!user && (

          <section className="account-section" id="account">

            <div className="account-intro">

              <span className="eyebrow">
                JOIN OUR COMMUNITY
              </span>

              <h2>
                Be part of
                <br />
                something <span>exciting.</span>
              </h2>

              <p>
                Create your account to publish events and manage
                your own event listings.
              </p>

            </div>

            <div className="auth-card">

              <div className="auth-tabs">

                <button
                  type="button"
                  className={authMode === 'login' ? 'active' : ''}
                  onClick={() => {
                    setAuthMode('login')
                    setError('')
                    setMessage('')
                  }}
                >
                  Login
                </button>

                <button
                  type="button"
                  className={authMode === 'register' ? 'active' : ''}
                  onClick={() => {
                    setAuthMode('register')
                    setError('')
                    setMessage('')
                  }}
                >
                  Register
                </button>

              </div>

              <h3>
                {authMode === 'login'
                  ? 'Welcome back!'
                  : 'Create an account'}
              </h3>

              <p className="auth-subtitle">
                {authMode === 'login'
                  ? 'Login to manage your events.'
                  : 'Register to start creating events.'}
              </p>

              <form onSubmit={handleAuthSubmit}>

                {authMode === 'register' && (

                  <div className="form-row">

                    <div className="form-group">
                      <label>First Name</label>

                      <input
                        name="firstName"
                        value={authData.firstName}
                        onChange={handleAuthChange}
                        placeholder="First name"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>Last Name</label>

                      <input
                        name="lastName"
                        value={authData.lastName}
                        onChange={handleAuthChange}
                        placeholder="Last name"
                        required
                      />
                    </div>

                  </div>

                )}

                <div className="form-group">
                  <label>Email Address</label>

                  <input
                    type="email"
                    name="email"
                    value={authData.email}
                    onChange={handleAuthChange}
                    placeholder="Enter your email"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>Password</label>

                  <input
                    type="password"
                    name="password"
                    value={authData.password}
                    onChange={handleAuthChange}
                    placeholder="Enter your password"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="btn btn-primary auth-submit"
                >
                  {authMode === 'login'
                    ? 'Login to Account'
                    : 'Create Account'}
                </button>

              </form>

            </div>

          </section>

        )}

      </main>

      {/* FOOTER */}
      <footer className="footer">

        <a href="#home" className="brand">
          <span className="brand-icon">E</span>

          <span>
            Event<span className="brand-highlight">Hub</span>
          </span>
        </a>

        <p>Discover. Connect. Experience.</p>

        <span>© 2026 EventHub. All rights reserved.</span>

      </footer>

    </div>
  )
}

export default App
