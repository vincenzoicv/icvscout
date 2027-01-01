const year = new Date().toLocaleDateString('it-IT',{year:'numeric',timeZone:'Europe/Rome'});
document.querySelectorAll('[data-copyright-year]').forEach(node=>{node.textContent=year;});
