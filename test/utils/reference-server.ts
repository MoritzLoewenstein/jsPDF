/* eslint-disable no-console */
'use strict'

/**
 * The reference server collects and saves reference PDFs for the tests.
 */
import http from 'node:http'
const PORT = 9090
import fs from 'node:fs'

// Create a server
const server = http.createServer((request, response) => {
  const wstream = fs.createWriteStream(`./${request.url}`)

  wstream.on('error', () => {
    wstream.close()
    console.error(`Could not write to file '${request.url}'.`)
  })

  request.on('data', chunk => {
    wstream.write(chunk)
  })
  request.on('end', () => {
    wstream.end()
    console.log(`Created reference '${request.url}'`)
  })
  response.writeHead(200, {
    'Access-Control-Allow-Origin': '*'
  })
  response.end('Test has sent reference for ' + request.url)
})

// Lets start our server
server.listen(PORT, () => {
  console.log(`Server listening on: http://localhost:${PORT}`)
})
