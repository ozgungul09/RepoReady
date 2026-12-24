// Share only the fixed public tool URL. Never include README drafts or repository names.
;(function(){
  for(const block of document.querySelectorAll('[data-share-url]')){
    const button=block.querySelector('[data-copy-tool]')
    const fallback=block.querySelector('[data-link-fallback]')
    const address=block.querySelector('[data-link-input]')
    const status=block.querySelector('[data-share-status]')
    button.onclick=async()=>{
      const url=block.dataset.shareUrl
      fallback.hidden=true
      try{
        await navigator.clipboard.writeText(url)
        status.textContent='Tool link copied.'
      }catch{
        address.value=url
        fallback.hidden=false
        status.textContent='Copy the selected public tool link.'
        address.focus()
        address.select()
      }
    }
  }
})()
