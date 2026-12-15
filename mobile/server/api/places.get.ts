export default defineEventHandler((event) =>
  $fetch('https://photon.komoot.io/api/', {
    query: getQuery(event),
    headers: { 'User-Agent': 'SAKAY-student-project' }
  })
)