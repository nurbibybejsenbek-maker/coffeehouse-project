import http from 'k6/http'
import { check } from 'k6'

export const options = {
  vus: 20,
  duration: '30s',
  thresholds: {
    http_req_duration: ['p(95)<500'],
  },
}

export default function () {
  const res = http.get('http://localhost:3000/api/menu')
  check(res, { 'NFR-01 200': (r) => r.status === 200 })
}
