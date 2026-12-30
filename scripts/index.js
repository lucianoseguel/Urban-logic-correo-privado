/**
 * Urban Logic — Animaciones de entrada con ScrollReveal (si está disponible)
 */
if (typeof ScrollReveal !== 'undefined') {
  const sr = ScrollReveal({
    distance: '28px',
    duration: 750,
    easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
    reset: false,
    mobile: true,
  });

<<<<<<< HEAD
  sr.reveal('.hero-copy', { origin: 'bottom', delay: 80 });
  sr.reveal('.hero-logo-card', { origin: 'bottom', delay: 180 });
  sr.reveal('.service-card', { origin: 'bottom', interval: 90 });
  sr.reveal('.stat-card', { origin: 'bottom', interval: 90 });
  sr.reveal('.value-card', { origin: 'bottom', interval: 90 });
  sr.reveal('.form-card', { origin: 'bottom', delay: 120 });
  sr.reveal('.map-card', { origin: 'bottom', delay: 100 });
}
=======
// TITULO
    

    sr.reveal('#maintext',{
    duration: 2000,
    origin: 'bottom',
    distance: '150px'
    });



//TEXTO 1
    sr.reveal('#logoprincipal',{
            duration: 1000,
            origin: 'bottom',
            distance: '50px'
            });


sr.reveal('#encomienda, #objh2',{
            duration: 900,
            origin: 'left',
            distance: '200px'
            });

sr.reveal('#postal',{
    duration: 900,
    origin: 'right',
    distance: '200px'
    });
    


    sr.reveal('.svgmap',{
        duration: 900,
        origin: 'right',
        distance: '200px'
        });
        
    sr.reveal('#mappng',{
        duration: 900,
        origin: 'right',
        distance: '200px'
        });
            


//About us

sr.reveal('#aboutus',{
            duration: 1100,
            origin: 'left',
            distance: '300px'
            });
>>>>>>> 8fa5e4daa36deb5dc64af023b13b57bec77bdaf6
