//no فايده 
alert('hello admin ');
console.error("somthing wrong");
console.warn("this is a warning");
// تبديل الوضع الليلي/النهاري
document.getElementById('togglemod-id').onclick = function() {
    document.body.classList.toggle('light-mode');
    // تغيير الأيقونة حسب الوضع
    const icon = this.querySelector('i');
    if(document.body.classList.contains('light-mode')) {
        icon.classList.remove('fa-sun');
        icon.classList.add('fa-moon');
    } else {
        icon.classList.remove('fa-moon');
        icon.classList.add('fa-sun');
    }
};
    // عند تحميل الصفحة: طبّق الوضع المحفوظ في localStorage
    if(localStorage.getItem('theme') === 'light') {
        document.body.classList.add('light-mode');
        const icon = document.getElementById('togglemod-id').querySelector('i');
        icon.classList.remove('fa-sun');
        icon.classList.add('fa-moon');
    }

    // عند الضغط على زر التبديل
    document.getElementById('togglemod-id').onclick = function() {
        document.body.classList.toggle('light-mode');
        const icon = this.querySelector('i');
        if(document.body.classList.contains('light-mode')) {
            icon.classList.remove('fa-sun');
            icon.classList.add('fa-moon');
            localStorage.setItem('theme', 'light');
        } else {
            icon.classList.remove('fa-moon');
            icon.classList.add('fa-sun');
            localStorage.setItem('theme', 'dark');
        }
    };