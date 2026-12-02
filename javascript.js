let name = "fatima";
let age = 20;
let c = "BS IT";
let a = 5;
a += 10;
function sub(a, b) {
    return a - b;

}
y = sub(6, 3);
console.log("value is " + y);

console.log(name, age, c, a);
const para = document.querySelectorAll("p");
console.log(para.length);
para.forEach(function (para) {
    para.style.color = "red";
});
const moreBtn = document.getElementById("moreBtn"); const moreText = document.getElementById("moreText"); moreBtn.addEventListener("click", function () { moreText.classList.toggle("hidden"); if (moreText.classList.contains("hidden")) { moreBtn.textContent = "Read more"; } else { moreBtn.textContent = "Read less"; } });
let count = 0; const countText = document.getElementById("count"); document.getElementById("plus").addEventListener("click", function () { count = count + 1; countText.textContent = count; }); document.getElementById("minus").addEventListener("click", function () { count = count - 1; countText.textContent = count; });
