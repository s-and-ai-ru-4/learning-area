// The example teaches objects, animation, and collision detection with Canvas 2D.
const canvas = document.querySelector("canvas");
const fallback = document.querySelector("#canvas-fallback");

function showCanvasFallback() {
  if (canvas) canvas.hidden = true;
  if (fallback) fallback.hidden = false;
}

if (!canvas || typeof canvas.getContext !== "function") {
  showCanvasFallback();
} else {
  let ctx;

  try {
    ctx = canvas.getContext("2d");
  } catch {
    // Some browsers expose getContext but cannot provide a 2D context.
  }

  if (!ctx) {
    showCanvasFallback();
  } else {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    function random(min, max) {
      return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    function randomRGB() {
      return `rgb(${random(0, 255)}, ${random(0, 255)}, ${random(0, 255)})`;
    }

    class Ball {
      constructor(x, y, velX, velY, color, size) {
        this.x = x;
        this.y = y;
        this.velX = velX;
        this.velY = velY;
        this.color = color;
        this.size = size;
      }

      draw() {
        ctx.beginPath();
        ctx.fillStyle = this.color;
        ctx.arc(this.x, this.y, this.size, 0, 2 * Math.PI);
        ctx.fill();
      }

      update() {
        if (this.x + this.size >= canvas.width || this.x - this.size <= 0) {
          this.velX = -this.velX;
        }
        if (this.y + this.size >= canvas.height || this.y - this.size <= 0) {
          this.velY = -this.velY;
        }
        this.x += this.velX;
        this.y += this.velY;
      }

      collisionDetect(balls) {
        for (const other of balls) {
          if (other === this) continue;
          const dx = this.x - other.x;
          const dy = this.y - other.y;
          const distance = Math.hypot(dx, dy);
          if (distance < this.size + other.size) {
            other.color = this.color = randomRGB();
          }
        }
      }
    }

    const balls = [];
    while (balls.length < 25) {
      const size = random(10, 20);
      balls.push(
        new Ball(
          random(size, canvas.width - size),
          random(size, canvas.height - size),
          random(-7, 7) || 1,
          random(-7, 7) || 1,
          randomRGB(),
          size,
        ),
      );
    }

    canvas.dataset.ballCount = String(balls.length);
    const interactionStatus = document.querySelector("#interaction-status");
    canvas.addEventListener("click", () => {
      const ball = balls[random(0, balls.length - 1)];
      ball.color = randomRGB();
      if (interactionStatus) interactionStatus.textContent = "Changed one ball’s color.";
    });

    function loop() {
      ctx.fillStyle = "rgb(0 0 0 / 25%)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (const ball of balls) {
        ball.draw();
        ball.update();
        ball.collisionDetect(balls);
      }
      requestAnimationFrame(loop);
    }

    loop();

    window.addEventListener("resize", () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    });
  }
}
