(function (global) {
  'use strict';

  var SP = (global.StickerPlatform = global.StickerPlatform || {});

  function resolveFaceCanvas(tex, finish) {
    if (finish === 'washi' && tex.finishes && tex.finishes.washi) {
      return tex.finishes.washi;
    }
    return tex.canvas;
  }

  function drawFaceLayers(ctx, tex, drawW, drawH, finish) {
    var face = resolveFaceCanvas(tex, finish);
    if (finish === 'washi') {
      var prevA = ctx.globalAlpha;
      ctx.globalAlpha = prevA * 0.94;
      ctx.drawImage(face, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      ctx.globalAlpha = prevA;
      return;
    }
    ctx.drawImage(face, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
    if (finish === 'foil' && tex.finishes && tex.finishes.foil) {
      ctx.drawImage(tex.finishes.foil, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
    } else if (finish === 'holo' && tex.finishes && tex.finishes.holo) {
      var prevOp = ctx.globalCompositeOperation;
      var prevAl = ctx.globalAlpha;
      ctx.globalAlpha = prevAl * 0.30;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(tex.finishes.holo, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      ctx.globalCompositeOperation = prevOp;
      ctx.globalAlpha = prevAl;
    }
  }

  // 1. 18-Strip True-Curl Physical Peel Renderer (arbitrary peelAngle + finish + snapSpring bounce)
  function drawPeelingSticker(ctx, tex, cx, cy, drawW, drawH, progress, peelAngle, showGloss, finish, snapSpring) {
    if (!ctx || !tex || !tex.canvas) return;
    var sp = Number(snapSpring) || 0;
    var p = Math.max(0, Math.min(1, Number(progress) || 0));
    var ang = Number(peelAngle) || 0;
    var mode = finish || 'gloss';
    var diag = Math.hypot(drawW, drawH) * 0.56;

    // Elastic spring recoil modulation when released partially peeled
    var spElastic = Math.max(-0.85, Math.min(0.85, sp));
    var effectiveP = Math.max(0, Math.min(1, p + Math.max(0, spElastic * 0.08)));

    // Crease travels from leading edge (+diag) back to trailing edge (-diag) as p: 0 -> 1
    var foldPos = diag - effectiveP * (diag * 1.94);
    var liftHeight = 4 + effectiveP * 24 + Math.abs(spElastic) * 7;

    // Projected perpendicular half-height of sticker along the crease line
    var perpHalf = Math.max(
      12,
      Math.abs(Math.sin(ang)) * drawW * 0.44 + Math.abs(Math.cos(ang)) * drawH * 0.44
    );

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);

    // Subtle elastic settle squash when snapping back flat onto PET liner
    if (Math.abs(spElastic) > 0.005) {
      ctx.scale(1 - spElastic * 0.032, 1 + spElastic * 0.024);
    }

    // A. Unpeeled flat portion still adhered to the PET backing sheet (x <= foldPos)
    ctx.save();
    ctx.beginPath();
    ctx.rect(-diag - 24, -diag - 24, foldPos + diag + 24.6, diag * 2 + 48);
    ctx.clip();
    ctx.rotate(-ang);
    drawFaceLayers(ctx, tex, drawW, drawH, mode);
    ctx.restore();

    if (effectiveP > 0.012 || Math.abs(spElastic) > 0.02) {
      // B. Layered cast shadow + ambient occlusion crease contact shadow on the PET sheet
      ctx.save();
      ctx.beginPath();
      ctx.rect(foldPos - 5, -diag - 24, diag * 2 + 48, diag * 2 + 48);
      ctx.clip();

      if (tex.cutoutMask) {
        ctx.save();
        ctx.translate(4 + effectiveP * 9, 3 + effectiveP * 6);
        ctx.globalAlpha = Math.min(0.28, 0.08 + effectiveP * 0.20);
        ctx.rotate(-ang);
        ctx.drawImage(tex.cutoutMask, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
        ctx.restore();
      }

      var shadowSpan = 24 + liftHeight * 1.22;
      var shadowGrad = ctx.createLinearGradient(foldPos - 4, 0, foldPos + shadowSpan, 0);
      shadowGrad.addColorStop(0.00, 'rgba(18, 11, 7, 0.34)');
      shadowGrad.addColorStop(0.38, 'rgba(18, 11, 7, 0.16)');
      shadowGrad.addColorStop(1.00, 'rgba(18, 11, 7, 0.0)');
      ctx.fillStyle = shadowGrad;
      ctx.fillRect(foldPos - 5, -perpHalf * 1.06, shadowSpan + 6, perpHalf * 2.12);
      ctx.restore();

      // C. 18-Strip seamlessly stitched foreshortened curl mesh deformation
      var strips = 18;
      var liftedSpan = Math.max(4, diag - foldPos);
      var stripW = liftedSpan / strips;
      var curX = foldPos;

      for (var i = 0; i < strips; i++) {
        var u0 = i / strips;
        var uMid = (i + 0.5) / strips;
        var sx0 = foldPos + u0 * liftedSpan;

        // Progressive curl curvature + spring whip wave along flap
        var springWhip = spElastic * Math.sin(uMid * Math.PI * 1.15) * 0.28;
        var bendAngle = Math.sin(uMid * Math.PI * 0.78) * (0.26 + effectiveP * 0.42) + springWhip;
        var foreshorten = Math.max(0.54, Math.min(1.06, Math.cos(bendAngle)));
        var dx = stripW * foreshorten;

        // Smooth arch elevation perpendicular to peel direction
        var archLift = -Math.sin(uMid * Math.PI * 0.88) * (3.2 + effectiveP * 8.2) - spElastic * Math.pow(uMid, 1.2) * 7.5;

        ctx.save();
        ctx.beginPath();
        ctx.rect(curX - 0.65, -diag - 26, dx + 1.45, diag * 2 + 52);
        ctx.clip();

        // Map source slice [sx0, sx0 + stripW] continuously onto [curX, curX + dx]
        ctx.translate(curX - sx0 * foreshorten, archLift);
        ctx.scale(foreshorten, 1);
        ctx.rotate(-ang);
        drawFaceLayers(ctx, tex, drawW, drawH, mode);
        ctx.restore();

        curX += dx;
      }

      // D. Curled-back translucent off-white adhesive lip reflected over the fold crease
      if (tex.backCanvas) {
        var lipW = 6 + Math.sin(effectiveP * Math.PI) * 15 + Math.abs(spElastic) * 4;
        ctx.save();
        ctx.beginPath();
        ctx.rect(foldPos - lipW * 0.28, -diag - 24, lipW, diag * 2 + 48);
        ctx.clip();
        ctx.globalAlpha = Math.min(0.84, 0.46 + effectiveP * 0.28);
        // Mirror around x = foldPos so the sticker's exact silhouette rolls over the crease
        ctx.translate(foldPos * 2, -1.2 - effectiveP * 2.2);
        ctx.scale(-0.88, 1);
        ctx.rotate(-ang);
        ctx.drawImage(tex.backCanvas, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
        ctx.restore();
      }

      // E. Crisp finish-reactive specular highlight ridge along the peel crease
      if (showGloss !== false && mode !== 'washi') {
        ctx.save();
        var creaseW = 22 + effectiveP * 8;
        var creaseGrad = ctx.createLinearGradient(foldPos - 7, 0, foldPos + creaseW - 7, 0);
        if (mode === 'holo') {
          creaseGrad.addColorStop(0.00, 'rgba(255, 140, 220, 0)');
          creaseGrad.addColorStop(0.32, 'rgba(255, 232, 130, 0.62)');
          creaseGrad.addColorStop(0.52, 'rgba(140, 255, 230, 0.78)');
          creaseGrad.addColorStop(0.74, 'rgba(175, 165, 255, 0.52)');
          creaseGrad.addColorStop(1.00, 'rgba(255, 255, 255, 0)');
        } else if (mode === 'foil') {
          creaseGrad.addColorStop(0.00, 'rgba(255, 226, 130, 0)');
          creaseGrad.addColorStop(0.46, 'rgba(255, 248, 206, 0.82)');
          creaseGrad.addColorStop(0.70, 'rgba(238, 186, 76, 0.42)');
          creaseGrad.addColorStop(1.00, 'rgba(255, 215, 110, 0)');
        } else {
          creaseGrad.addColorStop(0.00, 'rgba(255, 255, 255, 0)');
          creaseGrad.addColorStop(0.44, 'rgba(255, 253, 242, 0.76)');
          creaseGrad.addColorStop(1.00, 'rgba(255, 255, 255, 0)');
        }
        ctx.fillStyle = creaseGrad;
        ctx.beginPath();
        ctx.rect(foldPos - 7, -perpHalf * 0.92, creaseW, perpHalf * 1.84);
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  // 2. Floating Carry Sticker + DIY Transform + Finish Shader + Curved Rose-Gold Tweezers
  function drawFloatingSticker(ctx, tex, x, y, drawW, drawH, vx, vy, toolMode, showGloss, t, finish, extraScale, rotation, flipX, snapLock) {
    if (!ctx || !tex || !tex.canvas) return;
    var velX = Number(vx) || 0;
    var velY = Number(vy) || 0;
    var time = Number(t) || 0;
    var mode = finish || 'gloss';
    var scExtra = (extraScale != null && Number(extraScale) > 0) ? Number(extraScale) : 1;
    var rot = Number(rotation) || 0;
    var sxFlip = (flipX === true || flipX === -1) ? -1 : 1;
    var snapped = Math.max(0, Math.min(1, Number(snapLock) || 0));

    var velTilt = Math.max(-0.25, Math.min(0.25, velX * 0.011)) * (1 - snapped * 0.85);
    var speed = Math.hypot(velX, velY);
    var wobbleAmp = (Math.min(0.036, speed * 0.0012) + 0.007 * Math.sin(time * 6.5)) * (1 - snapped * 0.85);
    var jellyX = 1 + Math.sin(time * 13.5) * wobbleAmp;
    var jellyY = 1 - Math.sin(time * 13.5) * wobbleAmp * 0.84;

    var scaleLift = (1.055 - snapped * 0.048) * scExtra;
    var dw = drawW * scaleLift;
    var dh = drawH * scaleLift;

    ctx.save();
    ctx.translate(x, y);

    // A. Two-layer elevated floating silhouette shadow (hugs board tightly when magnetically snapped!)
    var shMask = snapped > 0.5 ? (tex.placedMask || tex.cutoutMask) : tex.cutoutMask;
    if (shMask) {
      var shFactor = 1 - snapped * 0.78;
      var shX = (8 - Math.max(-5, Math.min(5, velX * 0.18))) * shFactor;
      var shY = (17 - Math.max(-4, Math.min(4, velY * 0.14))) * shFactor;
      ctx.save();
      ctx.translate(shX, shY);
      ctx.rotate(rot + velTilt);
      ctx.scale(sxFlip * jellyX, jellyY);
      ctx.globalAlpha = 0.14 * shFactor;
      ctx.drawImage(shMask, -dw * 0.52, -dh * 0.52, dw * 1.04, dh * 1.04);
      ctx.globalAlpha = 0.22 * (0.45 + 0.55 * shFactor);
      ctx.drawImage(shMask, -dw * 0.5, -dh * 0.5, dw, dh);
      ctx.restore();
    }

    // B. Transformed floating sticker body + live tilt-reactive finish shader pass
    ctx.save();
    ctx.rotate(rot + velTilt);
    ctx.scale(sxFlip * jellyX, jellyY);

    var dynTiltX = Math.max(-1, Math.min(1, velX * 0.042 + Math.sin(time * 1.5 + x * 0.004) * 0.34));
    var dynTiltY = Math.max(-1, Math.min(1, velY * 0.042 + Math.cos(time * 1.2 + y * 0.004) * 0.26));

    if (showGloss !== false && SP.StickerBaker && typeof SP.StickerBaker.drawStickerWithFinish === 'function') {
      // Show seamless welded look when snapped right onto target, translucent clear-PET rim when freely floating!
      SP.StickerBaker.drawStickerWithFinish(ctx, tex, 0, 0, dw, dh, mode, dynTiltX, dynTiltY, time, 0.24, snapped > 0.6);
    } else {
      drawFaceLayers(ctx, tex, dw, dh, mode);
    }
    ctx.restore();

    // C. Sleek curved rose-gold craft tweezers pinching upper-right rim (never mirrored by flipX!)
    if (toolMode === 'tweezers') {
      ctx.save();
      ctx.rotate(velTilt * 0.55);
      drawCraftTweezers(ctx, dw * 0.26, -dh * 0.22);
      ctx.restore();
    }

    ctx.restore();
  }

  // Sleek illustrated curved rose-gold Japanese precision craft tweezers
  function drawCraftTweezers(ctx, tipX, tipY) {
    if (!ctx) return;
    ctx.save();
    ctx.translate(tipX, tipY);
    ctx.rotate(-0.42);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Soft elevated drop shadow
    ctx.strokeStyle = 'rgba(18, 10, 8, 0.28)';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.moveTo(4, 7);
    ctx.quadraticCurveTo(38, -2, 88, -21);
    ctx.stroke();

    // Multi-stop brushed rose-gold / champagne metallic gradient
    var metalGrad = ctx.createLinearGradient(0, -8, 90, -25);
    metalGrad.addColorStop(0.00, '#fff7ed');
    metalGrad.addColorStop(0.28, '#f3c6a3');
    metalGrad.addColorStop(0.58, '#d5936e');
    metalGrad.addColorStop(0.82, '#f5d2b6');
    metalGrad.addColorStop(1.00, '#a66b4e');

    // Lower curved prong
    ctx.strokeStyle = '#38251f';
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(0, 1.1);
    ctx.quadraticCurveTo(32, -4, 88, -18);
    ctx.stroke();
    ctx.strokeStyle = metalGrad;
    ctx.lineWidth = 3.6;
    ctx.stroke();

    // Upper curved prong
    ctx.strokeStyle = '#38251f';
    ctx.lineWidth = 6.4;
    ctx.beginPath();
    ctx.moveTo(0, -0.3);
    ctx.quadraticCurveTo(30, -16.5, 88, -26.5);
    ctx.stroke();
    ctx.strokeStyle = metalGrad;
    ctx.lineWidth = 3.8;
    ctx.stroke();

    // Crisp champagne specular ridge along upper spine
    ctx.strokeStyle = 'rgba(255, 252, 245, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(5, -2.2);
    ctx.quadraticCurveTo(31, -15.8, 83, -25.8);
    ctx.stroke();

    // Delicate milled grip grooves on upper arm
    ctx.strokeStyle = 'rgba(90, 52, 38, 0.55)';
    ctx.lineWidth = 1.15;
    for (var g = 0; g < 3; g++) {
      var gx = 46 + g * 6.5;
      var gy = -18.5 - g * 1.4;
      ctx.beginPath();
      ctx.moveTo(gx, gy - 1.8);
      ctx.lineTo(gx + 1.4, gy + 1.8);
      ctx.stroke();
    }

    // Welded rose-gold end cap
    ctx.fillStyle = '#da9b71';
    ctx.strokeStyle = '#38251f';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(88, -22.2, 5.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 248, 236, 0.75)';
    ctx.beginPath();
    ctx.arc(86.6, -23.6, 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // 3. Full-Sheet Diagonal Waste Border Peel (排废丝滑 · 带真实镜像镂空折角!)
  function drawWasteBorderSheet(ctx, wasteCanvas, sheetW, sheetH, peelProgress, t) {
    if (!ctx || !wasteCanvas || peelProgress >= 1.08) return;
    var p = Math.max(0, Number(peelProgress) || 0);
    var time = Number(t) || 0;

    // Diagonal peel travels from top-right corner (sheetW, 0) down-left toward (0, sheetH)
    var diagSpan = sheetW + sheetH;
    var flutter = p < 0.03 ? Math.sin(time * 3.3) * 3.6 : 0;
    var cutDist = 66 + flutter * 0.45 + p * (diagSpan * 1.05);

    // Fold line L: (sheetW - x) + y = cutDist
    var pTop = { x: sheetW - cutDist, y: 0 };
    var pRight = { x: sheetW, y: cutDist };

    // Exact segment of fold line L clipped to [0..sheetW] x [0..sheetH]
    var segA = {
      x: Math.max(0, Math.min(sheetW, sheetW - cutDist)),
      y: Math.max(0, cutDist - sheetW)
    };
    var segB = {
      x: Math.min(sheetW, Math.max(0, sheetW + sheetH - cutDist)),
      y: Math.min(sheetH, Math.max(0, cutDist))
    };

    ctx.save();

    // A. Remaining unpeeled portion of waste film: (sheetW - x) + y >= cutDist
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(-40, 0);
    ctx.lineTo(-40, sheetH + 40);
    ctx.lineTo(sheetW + 40, sheetH + 40);
    ctx.lineTo(sheetW, pRight.y);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(wasteCanvas, 0, 0, sheetW, sheetH);
    ctx.restore();

    // B. Soft cast shadow underneath the diagonal peel crease
    var foldLen = Math.hypot(segB.x - segA.x, segB.y - segA.y);
    if (foldLen > 3) {
      var nx = -0.7071;
      var ny = 0.7071;
      var shReach = 28 + Math.min(34, p * 42);
      var midX = (segA.x + segB.x) * 0.5;
      var midY = (segA.y + segB.y) * 0.5;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, sheetW, sheetH);
      ctx.clip();
      var shGrad = ctx.createLinearGradient(midX, midY, midX + nx * shReach, midY + ny * shReach);
      shGrad.addColorStop(0.00, 'rgba(18, 12, 8, 0.34)');
      shGrad.addColorStop(0.45, 'rgba(18, 12, 8, 0.14)');
      shGrad.addColorStop(1.00, 'rgba(18, 12, 8, 0.0)');
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.moveTo(segA.x, segA.y);
      ctx.lineTo(segB.x, segB.y);
      ctx.lineTo(segB.x + nx * shReach, segB.y + ny * shReach);
      ctx.lineTo(segA.x + nx * shReach, segA.y + ny * shReach);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // C. Silky translucent curled-back PET flap (exact 45-deg reflection of peeled waste film + cutouts!)
    var flapTipX = sheetW - cutDist + flutter * 0.7;
    var flapTipY = cutDist + flutter * 0.7;

    ctx.save();
    // Clip to the reflected half-plane (bottom-left side of fold line L) so only peeled film is mirrored
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(-sheetH - 80, 0);
    ctx.lineTo(-sheetH - 80, sheetH + sheetW + 80);
    ctx.lineTo(sheetW, sheetH + sheetW + 80);
    ctx.lineTo(pRight.x, pRight.y);
    ctx.closePath();
    ctx.clip();

    // Mirror transform across (sheetW - x) + y = cutDist: x' = y + sheetW - cutDist, y' = x + cutDist - sheetW
    ctx.save();
    ctx.translate(flutter * 0.55, flutter * 0.55);
    ctx.transform(0, 1, 1, 0, sheetW - cutDist, cutDist - sheetW);
    ctx.globalAlpha = 0.84;
    ctx.drawImage(wasteCanvas, 0, 0, sheetW, sheetH);

    // Silky warm frosted sheen across the curled underside of the waste webbing
    ctx.globalCompositeOperation = 'source-atop';
    var underGrad = ctx.createLinearGradient(sheetW, 0, Math.max(0, sheetW - cutDist), Math.min(sheetH, cutDist));
    underGrad.addColorStop(0.00, 'rgba(245, 198, 114, 0.72)');
    underGrad.addColorStop(0.55, 'rgba(255, 240, 212, 0.58)');
    underGrad.addColorStop(1.00, 'rgba(255, 253, 246, 0.86)');
    ctx.fillStyle = underGrad;
    ctx.fillRect(0, 0, sheetW, sheetH);
    ctx.restore();
    ctx.restore();

    // D. Specular fold highlight ridge & rolled corner outline
    if (foldLen > 3) {
      ctx.save();
      var ridgeMidX = (segA.x + segB.x) * 0.5;
      var ridgeMidY = (segA.y + segB.y) * 0.5;
      var ridgeGrad = ctx.createLinearGradient(ridgeMidX + 7, ridgeMidY - 7, ridgeMidX - 14, ridgeMidY + 14);
      ridgeGrad.addColorStop(0.00, 'rgba(255, 255, 255, 0)');
      ridgeGrad.addColorStop(0.42, 'rgba(255, 252, 240, 0.86)');
      ridgeGrad.addColorStop(1.00, 'rgba(255, 236, 196, 0)');
      ctx.strokeStyle = ridgeGrad;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(segA.x, segA.y);
      ctx.lineTo(segB.x, segB.y);
      ctx.stroke();

      // Crisp folded corner triangle rim highlight when corner tip is still visible
      if (cutDist < Math.min(sheetW, sheetH) * 0.95) {
        ctx.beginPath();
        ctx.moveTo(segA.x, segA.y);
        ctx.quadraticCurveTo(
          (segA.x + flapTipX) * 0.5 - 3,
          (segA.y + flapTipY) * 0.5 + 3,
          flapTipX,
          flapTipY
        );
        ctx.quadraticCurveTo(
          (segB.x + flapTipX) * 0.5 + 6,
          (segB.y + flapTipY) * 0.5 - 4,
          segB.x,
          segB.y
        );
        ctx.strokeStyle = 'rgba(255, 246, 224, 0.90)';
        ctx.lineWidth = 1.9;
        ctx.stroke();
      }
      ctx.restore();
    }

    // E. Tempting fluttering corner cue at p < 0.05
    if (p < 0.05) {
      ctx.save();
      var glow = 0.55 + 0.45 * Math.sin(time * 4.2);
      ctx.fillStyle = 'rgba(46, 28, 20, 0.88)';
      ctx.font = '800 11.5px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('撕开排废', flapTipX + 26, flapTipY - 22);

      ctx.strokeStyle = 'rgba(255, 224, 130, ' + glow.toFixed(2) + ')';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(flapTipX, flapTipY, 11 + glow * 4.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  // 4. Un-smoothed Large Sticker Corner Hint & Squeegee Sweep Effect
  function drawUnpressedHint(ctx, tex, x, y, drawW, drawH, pressProgress, t) {
    if (!ctx || pressProgress >= 1) return;
    var prog = Math.max(0, Number(pressProgress) || 0);
    var remain = 1 - prog;
    var time = Number(t) || 0;

    ctx.save();
    ctx.translate(x, y);

    // Subtle translucent trapped-air wave sheen
    var sweep = (time * 0.85) % 1;
    var bandX = -drawW * 0.42 + sweep * drawW * 0.84;
    var g = ctx.createLinearGradient(bandX - 20, -drawH * 0.4, bandX + 20, drawH * 0.4);
    g.addColorStop(0.0, 'rgba(255, 255, 255, 0)');
    g.addColorStop(0.5, 'rgba(255, 246, 204, ' + (0.46 * remain).toFixed(2) + ')');
    g.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, drawW * 0.37, drawH * 0.37, 0, 0, Math.PI * 2);
    ctx.fill();

    // Raised craft pill prompt + smoothing progress bar
    var pulse = 0.72 + 0.28 * Math.sin(time * 5);
    var bw = 66, bh = 23;
    var bx = -bw * 0.5, by = -bh * 0.5;
    ctx.fillStyle = 'rgba(42, 30, 24, 0.88)';
    ctx.strokeStyle = 'rgba(245, 195, 108, ' + pulse.toFixed(2) + ')';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(bx, by, bw, bh, 11);
    } else {
      ctx.rect(bx, by, bw, bh);
    }
    ctx.fill();
    ctx.stroke();

    if (prog > 0.02) {
      ctx.fillStyle = 'rgba(245, 195, 108, 0.32)';
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(bx + 2, by + 2, (bw - 4) * prog, bh - 4, 9);
      } else {
        ctx.rect(bx + 2, by + 2, (bw - 4) * prog, bh - 4);
      }
      ctx.fill();
    }

    ctx.fillStyle = '#ffe9ae';
    ctx.font = '700 10.5px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('划过抹平', 0, 0.5);

    ctx.restore();
  }

  // 5. 3D Double-Sided Card Flip Cosine X-Scale + Shadow Intensity Helper
  function getCardFlipScaleX(flipAnim) {
    var f = Math.max(0, Math.min(1, Number(flipAnim) || 0));
    var rawCos = Math.cos(f * Math.PI);
    var shadow = Math.sin(f * Math.PI);
    return {
      scaleX: rawCos,
      absScaleX: Math.max(0.018, Math.abs(rawCos)),
      shadow: shadow,
      flipped: f >= 0.5,
      valueOf: function () { return rawCos; }
    };
  }

  SP.PeelFX = {
    drawPeelingSticker: drawPeelingSticker,
    drawFloatingSticker: drawFloatingSticker,
    drawWasteBorderSheet: drawWasteBorderSheet,
    drawUnpressedHint: drawUnpressedHint,
    drawCraftTweezers: drawCraftTweezers,
    getCardFlipScaleX: getCardFlipScaleX
  };
})(window);
