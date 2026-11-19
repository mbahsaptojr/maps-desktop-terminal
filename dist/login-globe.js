"use strict";

(() => {
  // Natural Earth v5.1.2, 1:50m Admin 0 countries (public domain).
  // Each bit and index refers to an existing point in the shared spherical field.
  const globePointCount = 19000;
  const landMask = atob("AAAAAAAAABAAQkBASAgJYSEhJAWEhJAREhICAkJICQgIIQEkZoBMlJABMDQABkDAgRgZAgdm5MBMmJEjM3MEJsXchZl5EvNi4tnMuplte+kt/vXVt7z3Vv/+ytve+ztff+3t/u+1t7/3dt722tv7/ztrd++t/O2Vt/P+dvb+2lv5+ytv5+2t7N23s/L2Vsbu31t5uytn5e+tjJ23tfJ3VkbO30k5OS8v5e+kzJy703JzRlbOzEm5OSMn5eaM/Jyb0zJzRl7OzEnZOSMnZ+aE/Jyb07NzQm7PzIn5OTMn5+aE3Z6bU/NzYm7Ozcm5OTen5+a03J6b0/Nzam7Pzcm5PTen5+bU3Jybk3Nzak7Pzam5OTcn5+TU3Jyb03Nyam7Oyek5OTen5+TU3J6TU3Nyak7Pzam5OTen5uTU3Jyb03Nyak7Hzak5OTej5uTUjIybU3NyZk7Nyak5GTej5uTUjJqbU3MyZkbNyakZGSej5+TUjJqTkzM6RkbO6akZFScj5tTcjJqTUzMqRkbM6Yk5FScj5tScnJiTE3MqRk7MqBk5MSen5tScmJxRE3IqRkzMqBkxMScn5FSMmJhRE2IiRk7MqTkxOScn5FSMmJhRU3IyRkzMqRk5MSMn5ESMmJpREzJ6Rk7JiBkxNSMmZPSMmJoRE2JqTk7I6BkxNaMmZNSMnJJRE2JqRkzIqBkxJaMnZNSMmJJRE2JKRk/IqBkxJaMmxNSMmpJRE2JKRk3JqDkxJaMmxJScmpJRU2JKRk3JqSk1JacmxJScmpJTU2JKTkGJKSk1JaemxJSckpJTc0pKTkGJKTklJaekhJScgtJTc0pKTkmJKSklJaOklJScghJTckpKTkEpKTklJaKitJScglJTckpKTkEpKTklJaKilJScglJTUEpKREEpKTglpabglBScglJSUEpKRkkpKTglpaaglBSYklJSUEpKRUkpKTAlpaSglBScmlJSQEpKRU0pKTA1paSAlBSaklJSQEpKDQUpKTAkpaSA1BQKklJSYEoKTQWpKTAkpKSAlBQKAlJSYUhISQGpKTQkpaSAlBQKAlJTYUhISQEpqTQEpKaCkJQKClJTcAhITQEhKRQEpKaAkJQKAlJSWAhITQEhKRQEpKagEJCaAkJSSAhITQEhKBUEhKaQEJASAkJRSAhITQEhKAUEhKKQEJASAkJRSAgITWEhKCUEhKKwEJCSAkJQSAgIRSEhICUEhKKQEJACAkJQSggIQSEhIAUUhKKQEBACAkJQCggIRSEhIAUVhaCQEBASgkJACigIRSEhICQUhICQUBACikJASgoKRSUhICQUhICUUBACSkJBSCoIBSWhICQUhICUUBACykJBSigIBSWhIAQUhICQUBACSkJBCCgKASWhIAQUhYKUVBACSkJBCCgIASWhIAQUhIISVBAASkJRCSgIASWhIAAUhIICVBAASlJRASgIBAWoIAAUhKICUBAACkJBACgIRAWoIAAUhKICUBAICkBBACgIRQWoIAAUpIICUBCIClBBACgIRQWoIBAVoIICUBCKCkBBACpARQWgIBAVoKIAUBSKClBBICoABQWgIBAVoIIAVACKClBBICoGRQWgABQVoIJCVAAKCkBBICpCRQGgABQVoKJCVAAKikABICpABYWgABQUoYJCVASKilABISpCBcWgiBQUgQJCUAAKikABKShCBcWggBwUgQJCUACKikEBKShCBcSggBQUgQJCUAAKikEBOSgCBcSggBQUgwJCUAAKiEEBKShCBYSgABQUowJSUAAKiEEBKSgCBYSgABQUogJSUAAKiEEBKSgCBYSoABQRggJyUAAKiEEBKCgABaSgABQQggJSUAAKiEEBKCgEBaSgABQQggJQUAAKCEEBKCAEBaCgABQQggJQUAAKSEEBKCAERaGgCBQQggJQUACKQEEBKCAERaCgCBSRggJQQACKQkEBKCAERaCgABSBggJQRAiKQkERKCIFBaCoABSFggJQRAiKQEERKAIFBaCIABSFgiJQRAqKQEERKAoFBaCIABSBoiJQVAKKQBERKAoFRaCIABSBIiJQFAKKQBEBKAJFRKCoBBSBIiJQFAqKQBEBKAJFRKAoBBSBIiJQFIqIQBEBKAJFROAoBBWBIiJQBIqIQFEAKgJFROAoFBGBIiJUBIqIQFEAKgJFROAIFBGBoiBUBIqIQFEoKgJFQKgIFBGBoiBUBIqAQBEoIgJFQagIFAGBoiBUBIqAUBEoIgJFQagIFAGBIlBEBIqAUBEoAgJFQIgIFAGhIlAEBIqAUBEoAgJFwIgIFAGhIlAEBIqAEBEoAgJF4IgIFAGhIlAEBIqAEREoAgJFoAgIFAEhIlAEBIqAERAoAkJFoAgIFAEhIlAEBIoAERAoAkJEoAgIFAEjIFAEBIoAERAoAEJEoAgIFAAiIFAAhIhAERAoAEZAoAAIEAAiIFAAhIBAARAgAERAoAAIEQACIEAAjAAAARAAAARCgAAIAAACIEAACIAAARAAAARAgAAYAAACIEAACIAAARAAAARCgAAQAAACIAAACIAAASAAAARCgAAQAAACAAAACAQAACAAAAQAAAAQAAAAAAAACAQAACAAAAQAAAAQAAAAQAAACIAAACAQAABAAAAQAAAAQAAAAIAAACAAAACAAAAQAAAAQCAAAAAAACAAAACAQAAAAAAAQAAAAACBACAAAACAAAAAAAAAQAAAAACBAAAAAACAAAAAAAAAQAAAAAABAAAAAACAAAAAAAIAAAAAAAABAAAAAACAAQAAAAIAAAAAAAABAAAABAAAAAAAAAIAAAAAAAAAAAAABAAAAAAAAAIAAAAAAAAAAAAABAAAAAAAAAIAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAIAAABAQAABKQAgAKBEhJaCEhJSIkBJSUkJKREkJKRklJaS0lJSc0tJSOkpLa2lpLT2lpbX0lJbe01N6ekvP6/k5P6/n9/y8nt/X83t+3+/v+fk9P6/39/z+n9/3+3v//+////////8=");
  const indonesiaIndices = new Set([8724, 8821, 8965, 9054, 9101, 9156, 9198, 9245, 9287, 9321, 9334, 9342, 9376, 9389, 9397, 9418, 9431, 9444, 9465, 9520, 9533, 9554, 9575, 9588, 9609, 9617, 9630, 9664, 9677, 9698, 9753, 9761, 9766, 9774, 9808, 9821, 9829, 9842, 9871, 9897, 9910, 9960, 9965, 9986, 9994, 10007, 10015, 10020, 10041, 10049, 10054, 10083, 10104, 10193, 10198, 10248, 10295, 10337, 10342, 10392, 10481, 10625, 10630, 10685, 10829, 10939]);

  const radians = Math.PI / 180;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const wrap = angle => Math.atan2(Math.sin(angle), Math.cos(angle));
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  let points;

  const shadeLevels = 18;
  const pointColors = Array.from({ length: shadeLevels }, (_, i) =>
    `rgba(20, 36, 59, ${i / (shadeLevels - 1)})`
  );
  const waveColors = Array.from({ length: shadeLevels }, (_, i) =>
    `rgba(255, 222, 168, ${i / (shadeLevels - 1)})`
  );
  const orbitCount = 15;
  const maxOrbitRadius = 1.23;
  const satelliteGlowRadius = 5;
  const canvasPadding = satelliteGlowRadius + 3;
  const orbitSegments = 64;
  const orbitShades = [.045, .085, .13, .17];
  const rippleLifetime = 5.1;
  let dispose;

  function destroy() {
    dispose?.();
    dispose = undefined;
  }

  function mount() {
    destroy();
    const canvas = document.getElementById("maps-connected-globe");
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;

    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const controller = new AbortController();
    const { signal } = controller;

    points ??= Array.from({ length: globePointCount }, (_, index) => {
      const y = 1 - (2 * index + 1) / globePointCount;
      const angle = index * goldenAngle;
      const ring = Math.sqrt(1 - y * y);
      const land = Boolean(landMask.charCodeAt(index >> 3) & (1 << (index & 7)));
      const sample = (Math.imul(index ^ (index >>> 7), 0x45d9f3b) >>> 0) / 0x100000000;
      return {
        x: ring * Math.cos(angle),
        y,
        z: ring * Math.sin(angle),
        land,
        oceanSize: !land && sample < .14 ? .3 + sample * 2 : 0,
        indonesia: indonesiaIndices.has(index)
      };
    });

    let latitude = -2 * radians;
    let longitude = 118 * radians;
    let drag = null;
    let frame = 0;
    let lastTime = 0;
    let ripples = [];
    const orbits = makeOrbits();
    let elapsed = 0;
    let visible = false;
    let width, height, centerX, centerY, baseRadius;

    function dot(a, b) {
      return a.x * b.x + a.y * b.y + a.z * b.z;
    }

    function surfacePoint(east, south) {
      const depth = Math.sqrt(Math.max(0, 1 - east * east - south * south));
      const along = depth * Math.cos(latitude) + south * Math.sin(latitude);
      return {
        x: along * Math.cos(longitude) - east * Math.sin(longitude),
        y: depth * Math.sin(latitude) - south * Math.cos(latitude),
        z: along * Math.sin(longitude) + east * Math.cos(longitude)
      };
    }

    function makeOrbits() {
      let seed = 8127;
      const random = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      // The previous renderer used 3 draws per point before generating these orbits.
      for (let i = 0; i < 3300; i++) random();
      return Array.from({ length: orbitCount }, (_, i) => {
        const tilt = random() * Math.PI;
        const turn = random() * Math.PI * 2;
        const radius = i < 11 ? 1 : 1.08 + random() * (maxOrbitRadius - 1.08);
        const phase = random() * Math.PI * 2;
        const speed = .15 + random() * .18;
        const cosTurn = Math.cos(turn);
        const sinTurn = Math.sin(turn);
        const cosTilt = Math.cos(tilt);
        const sinTilt = Math.sin(tilt);
        const position = angle => {
          const x = Math.cos(angle) * radius;
          const y = Math.sin(angle) * radius;
          return [x * cosTurn - y * cosTilt * sinTurn,
            x * sinTurn + y * cosTilt * cosTurn, y * sinTilt];
        };
        const path = Array.from({ length: orbitSegments + 1 }, (_, step) =>
          position(step * Math.PI * 2 / orbitSegments));
        return { path, position, phase, speed };
      });
    }

    function drawSatellites(project) {
      const paths = orbitShades.map(() => new Path2D());
      for (const { path } of orbits) {
        let previous = project(...path[0]);
        for (let i = 1; i < path.length; i++) {
          const current = project(...path[i]);
          const depth = (previous.depth + current.depth) / 2;
          const shade = Math.min(paths.length - 1, Math.floor(clamp((depth + 1) / 2, 0, 1) * paths.length));
          paths[shade].moveTo(previous.x, previous.y);
          paths[shade].lineTo(current.x, current.y);
          previous = current;
        }
      }
      ctx.lineWidth = .65;
      for (let i = 0; i < paths.length; i++) {
        ctx.strokeStyle = `rgba(255, 255, 255, ${orbitShades[i]})`;
        ctx.stroke(paths[i]);
      }

      for (const { position, phase, speed } of orbits) {
        const { x, y, depth } = project(...position(phase + elapsed * speed));
        const alpha = .3 + (clamp(depth, -1, 1) + 1) * .28;
        const glow = ctx.createRadialGradient(x, y, 0, x, y, satelliteGlowRadius);
        glow.addColorStop(0, `rgba(255, 255, 255, ${alpha * .6})`);
        glow.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(x - satelliteGlowRadius, y - satelliteGlowRadius, 2 * satelliteGlowRadius, 2 * satelliteGlowRadius);
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, 1.25, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function draw() {
      const radius = baseRadius;
      const sinLat = Math.sin(latitude);
      const cosLat = Math.cos(latitude);
      const sinLon = Math.sin(longitude);
      const cosLon = Math.cos(longitude);
      const dotSize = clamp(radius / 215, .85, 1.65);
      const batches = Array.from({ length: shadeLevels }, () => new Path2D());
      const orange = Array.from({ length: shadeLevels }, () => new Path2D());
      ctx.clearRect(0, 0, width, height);

      for (const point of points) {
        const along = point.x * cosLon + point.z * sinLon;
        const depth = along * cosLat + point.y * sinLat;
        if (depth < 0) continue;

        let lift = 0;
        let crest = 0;
        let reveal = 0;
        for (const ripple of ripples) {
          const age = ripple.age;
          if (reducedMotion.matches) {
            reveal = 1;
            continue;
          }
          const distance = Math.acos(clamp(dot(point, ripple.origin), -1, 1));
          const waveRadius = age * 1.55;
          const offset = distance - waveRadius;
          const envelope = Math.max(0, 1 - age / 2.35);
          const swell = Math.abs(offset) < .43
            ? Math.exp(-((offset / .125) ** 2)) * envelope
            : 0;
          crest = Math.max(crest, swell);
          lift += .052 * swell * Math.cos(offset * 16);
          if (point.indonesia) {
            const arrival = clamp((waveRadius - distance + .045) / .16, 0, 1);
            const fade = clamp((rippleLifetime - age) / 1.7, 0, 1);
            reveal = Math.max(reveal, arrival * fade);
          }
        }

        const x = centerX + radius * (point.z * cosLon - point.x * sinLon) * (1 + lift);
        const y = centerY + radius * (along * sinLat - point.y * cosLat) * (1 + lift);
        if (x < -2 || x > width + 2 || y < -2 || y > height + 2) continue;
        const glow = Math.max(crest * 1.3, point.indonesia ? reveal : 0);
        const surfaceSize = dotSize * (.44 + 1.49 * Math.sqrt(depth));
        const size = point.land || glow > .16 ? surfaceSize : surfaceSize * point.oceanSize;
        const opacity = point.land ? .76 * depth : point.oceanSize ? .22 : 0;
        const color = glow > .16 ? orange : batches;
        const intensity = color === orange
          ? clamp(opacity * .35 + glow * .96, 0, 1)
          : opacity;
        const shade = Math.round(intensity * (shadeLevels - 1));
        if (shade > 0) color[shade].rect(x - size / 2, y - size / 2, size, size);
      }

      for (let shade = 1; shade < shadeLevels; shade++) {
        ctx.fillStyle = pointColors[shade];
        ctx.fill(batches[shade]);
        ctx.fillStyle = waveColors[shade];
        ctx.fill(orange[shade]);
      }
      drawSatellites((x, y, z) => {
        const along = x * cosLon + z * sinLon;
        return {
          x: centerX + radius * (z * cosLon - x * sinLon),
          y: centerY + radius * (along * sinLat - y * cosLat),
          depth: along * cosLat + y * sinLat
        };
      });
    }



    function animate(time) {
      frame = 0;
      const delta = lastTime ? Math.min((time - lastTime) / 1000, .05) : 0;
      lastTime = time;
      if (!drag) longitude = wrap(longitude + .12 * delta);

      for (const ripple of ripples) ripple.age += delta;
      ripples = ripples.filter(ripple => ripple.age < rippleLifetime);
      elapsed += delta;

      draw();
      schedule();
    }

    function schedule() {
      if (!frame && visible && !document.hidden && !reducedMotion.matches) {
        frame = requestAnimationFrame(animate);
      }
    }

    function sync() {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
      draw();
      schedule();
    }

    function resize() {
      const bounds = canvas.getBoundingClientRect();
      width = bounds.width;
      height = bounds.height;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      centerX = width / 2;
      centerY = height / 2;
      const halfCanvas = Math.min(width, height) / 2;
      baseRadius = Math.max(1, (halfCanvas - canvasPadding) / maxOrbitRadius);
      draw();
      schedule();
    }



    function rippleAt(x, y) {
      const radius = baseRadius;
      const east = (x - centerX) / radius;
      const south = (y - centerY) / radius;
      const distance = east * east + south * south;
      if (distance > 1) return;
      const origin = surfacePoint(east, south);
      ripples.push({ origin, age: 0 });
      if (ripples.length > 5) ripples.shift();
      if (reducedMotion.matches) draw();
      else schedule();
    }

    canvas.addEventListener("pointerdown", event => {
      if (drag || event.button !== 0) return;
      const bounds = canvas.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      if (Math.hypot(x - centerX, y - centerY) > baseRadius) return;
      drag = { id: event.pointerId, x, y, startX: x, startY: y, moved: false };
      canvas.setPointerCapture(event.pointerId);
    }, { signal });
    canvas.addEventListener("pointermove", event => {
      if (drag?.id !== event.pointerId) return;
      const bounds = canvas.getBoundingClientRect();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      if (!drag.moved && Math.hypot(x - drag.startX, y - drag.startY) < 5) return;
      const sensitivity = 1.15 / (baseRadius);
      longitude = wrap(longitude - (x - drag.x) * sensitivity);
      latitude = clamp(latitude + (y - drag.y) * sensitivity, -1.48, 1.48);
      drag.x = x;
      drag.y = y;
      drag.moved = true;
      draw();
    }, { signal });
    canvas.addEventListener("pointerup", event => {
      if (drag?.id === event.pointerId && !drag.moved) rippleAt(drag.startX, drag.startY);
    }, { signal });
    canvas.addEventListener("lostpointercapture", event => {
      if (drag?.id === event.pointerId) drag = null;
    }, { signal });
    canvas.addEventListener("keydown", event => {
      switch (event.key) {
        case "ArrowLeft": longitude = wrap(longitude - .13); break;
        case "ArrowRight": longitude = wrap(longitude + .13); break;
        case "ArrowUp": latitude = clamp(latitude + .13, -1.48, 1.48); break;
        case "ArrowDown": latitude = clamp(latitude - .13, -1.48, 1.48); break;
        case "Enter": case " ": rippleAt(centerX, centerY); break;
        default: return;
      }
      event.preventDefault();
      draw();
    }, { signal });



    reducedMotion.addEventListener("change", () => {
      ripples = [];
      sync();
    }, { signal });
    document.addEventListener("visibilitychange", sync, { signal });

    const sizeObserver = new ResizeObserver(resize);
    const visibilityObserver = new IntersectionObserver(([entry]) => {
      if (visible === entry.isIntersecting || signal.aborted) return;
      visible = entry.isIntersecting;
      sync();
    });
    sizeObserver.observe(canvas);
    visibilityObserver.observe(canvas);
    resize();

    dispose = () => {
      cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      visibilityObserver.disconnect();
      controller.abort();
    };
  }

  window.MAPSLoginGlobe = { mount, destroy };
})();
