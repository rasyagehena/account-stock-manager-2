// public/js/carousel.js - Image Carousel Logic
class CardCarousel {
    constructor(container) {
        this.container = container;
        this.images = container.querySelectorAll('.carousel-image');
        this.indicators = container.querySelectorAll('.carousel-indicator');
        this.currentIndex = 0;
        this.interval = null;
        this.autoSlideDelay = 2000; // 2 seconds
        
        this.init();
    }
    
    init() {
        // Show first image
        this.showImage(0);
        
        // Set up indicators
        this.indicators.forEach((indicator, index) => {
            indicator.addEventListener('click', () => this.showImage(index));
        });
        
        // Auto-slide
        this.startAutoSlide();
        
        // Pause on hover
        this.container.addEventListener('mouseenter', () => this.stopAutoSlide());
        this.container.addEventListener('mouseleave', () => this.startAutoSlide());
    }
    
    showImage(index) {
        // Hide all images
        this.images.forEach(img => img.classList.remove('active'));
        this.indicators.forEach(ind => ind.classList.remove('active'));
        
        // Show selected image
        this.images[index].classList.add('active');
        this.indicators[index].classList.add('active');
        
        this.currentIndex = index;
    }
    
    nextImage() {
        const nextIndex = (this.currentIndex + 1) % this.images.length;
        this.showImage(nextIndex);
    }
    
    startAutoSlide() {
        if (this.images.length > 1) {
            this.interval = setInterval(() => this.nextImage(), this.autoSlideDelay);
        }
    }
    
    stopAutoSlide() {
        if (this.interval) {
            clearInterval(this.interval);
            this.interval = null;
        }
    }
}

// Initialize all carousels on page load
document.addEventListener('DOMContentLoaded', () => {
    const carouselContainers = document.querySelectorAll('.card-carousel');
    carouselContainers.forEach(container => new CardCarousel(container));
});