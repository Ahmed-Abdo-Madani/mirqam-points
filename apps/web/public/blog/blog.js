;(() => {
  document.addEventListener('DOMContentLoaded', () => {
    const toc = document.querySelector('.toc details')
    if (toc && matchMedia('(max-width:760px)').matches) toc.open = false
  })
})()
