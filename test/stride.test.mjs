import { test } from 'node:test'
import assert from 'node:assert/strict'
import { reverseStep } from '../public/scene/stride.js'

test('Хамелеон разворачивается до первого шага и движется головой вперёд', () => {
  for (const [start, camera] of [[.109,0],[.32,.08],[-.34,-.16]]) {
    let last = reverseStep(0,start,camera)
    for (let i=1;i<=200;i++) {
      const current = reverseStep(i/200,start,camera)
      assert.ok(current.phase >= last.phase)
      assert.ok(current.walk <= last.walk)
      if (current.walk < last.walk) assert.ok(current.facing > .9999)
      last = current
    }
    assert.ok(Math.abs(last.facing)<1e-8)
    assert.ok(Math.abs(last.walk-last.slide-.109)<1e-8)
  }
})
