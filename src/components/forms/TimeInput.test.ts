import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import TimeInput from './TimeInput.vue'

describe('TimeInput (24 h)', () => {
  it('pone los dos puntos al escribir y completa con ceros al salir', async () => {
    const w = mount(TimeInput, { props: { modelValue: '', 'onUpdate:modelValue': (v: string | null) => w.setProps({ modelValue: v }) } })
    const input = w.get('input')
    expect(input.attributes('type')).toBe('text')
    await input.setValue('1830')
    expect(w.props('modelValue')).toBe('18:30')
    await input.setValue('9')
    await input.trigger('blur')
    expect(w.props('modelValue')).toBe('09:00')
  })
})
