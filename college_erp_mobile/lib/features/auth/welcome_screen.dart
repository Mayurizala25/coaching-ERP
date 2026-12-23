import 'package:flutter/material.dart';

import '../../shared/ui/skillora_brand.dart';

class WelcomeScreen extends StatelessWidget {
  const WelcomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: skilloraNavy,
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, constraints) {
            final compact = constraints.maxHeight < 690;
            return Stack(
              fit: StackFit.expand,
              children: [
                const DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topCenter,
                      end: Alignment.bottomCenter,
                      colors: [
                        Color(0xFF031238),
                        Color(0xFF062A6E),
                        Color(0xFF0B469E),
                        Color(0xFF04194A),
                      ],
                      stops: [0.0, 0.38, 0.68, 1.0],
                    ),
                  ),
                ),
                Positioned(
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: constraints.maxHeight * .44,
                  child: const _CampusLandscape(),
                ),
                const Positioned.fill(
                  child: IgnorePointer(
                    child: CustomPaint(painter: _CornerRibbonsPainter()),
                  ),
                ),
                SingleChildScrollView(
                  padding: EdgeInsets.fromLTRB(
                    24,
                    compact ? 22 : 34,
                    24,
                    compact ? 22 : 30,
                  ),
                  child: ConstrainedBox(
                    constraints: BoxConstraints(
                      minHeight: constraints.maxHeight - (compact ? 44 : 64),
                    ),
                    child: IntrinsicHeight(
                      child: Column(
                        children: [
                          SizedBox(height: compact ? 8 : 16),
                          Image.asset(
                            skilloraLogoAsset,
                            width: compact ? 186 : 216,
                            height: compact ? 186 : 216,
                            fit: BoxFit.contain,
                            filterQuality: FilterQuality.high,
                            semanticLabel: 'Skillora official logo',
                          ),
                          SizedBox(height: compact ? 12 : 16),
                          Text(
                            'Learn  •  Manage  •  Grow',
                            style: TextStyle(
                              color: Colors.white.withValues(alpha: .94),
                              letterSpacing: .4,
                              fontSize: compact ? 14 : 15.5,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                          const Spacer(),
                          SizedBox(height: compact ? 136 : 178),
                          Text(
                            'Welcome to',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              color: skilloraGold,
                              fontSize: compact ? 22 : 24,
                              fontWeight: FontWeight.w700,
                              letterSpacing: -.2,
                            ),
                          ),
                          const SizedBox(height: 3),
                          Text(
                            'Skillora Academic ERP',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: compact ? 25 : 28,
                              height: 1.12,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -.5,
                            ),
                          ),
                          const SizedBox(height: 10),
                          Text(
                            'Your Smart Campus Management\nat Your Fingertips',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              color: Colors.white.withValues(alpha: .85),
                              fontSize: 14,
                              height: 1.4,
                            ),
                          ),
                          SizedBox(height: compact ? 20 : 26),
                          SizedBox(
                            width: 236,
                            height: 52,
                            child: FilledButton(
                              key: const ValueKey('welcome-continue'),
                              onPressed: () =>
                                  Navigator.of(context).pushNamed('/login'),
                              style: FilledButton.styleFrom(
                                backgroundColor: const Color(0xFFF3BA42),
                                foregroundColor: skilloraNavy,
                                elevation: 8,
                                shadowColor: skilloraGold.withValues(
                                  alpha: .32,
                                ),
                                shape: const StadiumBorder(),
                                textStyle: const TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                              child: const Row(
                                mainAxisSize: MainAxisSize.min,
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Flexible(
                                    child: Text(
                                      'Get Started',
                                      overflow: TextOverflow.ellipsis,
                                    ),
                                  ),
                                  SizedBox(width: 8),
                                  Icon(Icons.arrow_forward_rounded, size: 19),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            );
          },
        ),
      ),
    );
  }
}

class _CornerRibbonsPainter extends CustomPainter {
  const _CornerRibbonsPainter();

  @override
  void paint(Canvas canvas, Size size) {
    // Top-left blue & gold ribbon swoosh
    final topBlue = Path()
      ..moveTo(0, 0)
      ..lineTo(size.width * .48, 0)
      ..quadraticBezierTo(size.width * .24, size.height * .08, 0, size.height * .19)
      ..close();
    canvas.drawPath(
      topBlue,
      Paint()
        ..shader = const LinearGradient(
          colors: [Color(0xFF0E74E8), Color(0xFF08429B)],
        ).createShader(Rect.fromLTWH(0, 0, size.width * .5, size.height * .2)),
    );

    final topGold = Path()
      ..moveTo(0, size.height * .19)
      ..quadraticBezierTo(size.width * .24, size.height * .08, size.width * .48, 0);
    canvas.drawPath(
      topGold,
      Paint()
        ..color = skilloraGold
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3.2,
    );

    // Bottom-right blue & gold ribbon swoosh
    final bottomBlue = Path()
      ..moveTo(size.width, size.height)
      ..lineTo(size.width * .52, size.height)
      ..quadraticBezierTo(
        size.width * .78,
        size.height * .93,
        size.width,
        size.height * .82,
      )
      ..close();
    canvas.drawPath(
      bottomBlue,
      Paint()
        ..shader = const LinearGradient(
          colors: [Color(0xFF08429B), Color(0xFF0E74E8)],
        ).createShader(
          Rect.fromLTWH(
            size.width * .5,
            size.height * .8,
            size.width * .5,
            size.height * .2,
          ),
        ),
    );

    final bottomGold = Path()
      ..moveTo(size.width * .52, size.height)
      ..quadraticBezierTo(
        size.width * .78,
        size.height * .93,
        size.width,
        size.height * .82,
      );
    canvas.drawPath(
      bottomGold,
      Paint()
        ..color = skilloraGold
        ..style = PaintingStyle.stroke
        ..strokeWidth = 3.2,
    );
  }

  @override
  bool shouldRepaint(covariant _CornerRibbonsPainter oldDelegate) => false;
}

class _CampusLandscape extends StatelessWidget {
  const _CampusLandscape();

  @override
  Widget build(BuildContext context) =>
      CustomPaint(painter: _CampusPainter(), child: const SizedBox.expand());
}

class _CampusPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final horizon = size.height * .50;

    // Soft atmospheric sky glow behind the campus
    final glow = Paint()
      ..shader = RadialGradient(
        center: const Alignment(0, -0.2),
        radius: 0.9,
        colors: [
          const Color(0xFF6BB2FF).withValues(alpha: .28),
          const Color(0xFF1A58B8).withValues(alpha: .10),
          Colors.transparent,
        ],
      ).createShader(Offset.zero & size);
    canvas.drawRect(Offset.zero & size, glow);

    // Side wings
    final wingPaint = Paint()
      ..color = const Color(0xFF9AC5F4).withValues(alpha: .32);
    canvas.drawRect(
      Rect.fromLTWH(size.width * .09, horizon - 46, size.width * .24, 52),
      wingPaint,
    );
    canvas.drawRect(
      Rect.fromLTWH(size.width * .67, horizon - 46, size.width * .24, 52),
      wingPaint,
    );

    // Central academic building
    final centerLeft = size.width * .29;
    final centerWidth = size.width * .42;
    final centerTop = horizon - 78;
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        Rect.fromLTWH(centerLeft, centerTop, centerWidth, 84),
        const Radius.circular(3),
      ),
      Paint()..color = const Color(0xFFD5E9FF).withValues(alpha: .46),
    );

    // Classical pediment / roof
    final roof = Path()
      ..moveTo(centerLeft - 10, centerTop + 2)
      ..lineTo(size.width * .5, centerTop - 32)
      ..lineTo(centerLeft + centerWidth + 10, centerTop + 2)
      ..close();
    canvas.drawPath(
      roof,
      Paint()..color = const Color(0xFF8ABCF0).withValues(alpha: .48),
    );

    // Windows
    final winPaint = Paint()
      ..color = const Color(0xFF0A2E66).withValues(alpha: .65);
    for (var col = 0; col < 5; col++) {
      final wx = centerLeft + 14 + col * (centerWidth - 28) / 5;
      for (var row = 0; row < 3; row++) {
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            Rect.fromLTWH(wx, centerTop + 14 + row * 21, centerWidth / 10, 13),
            const Radius.circular(2),
          ),
          winPaint,
        );
      }
    }

    // Foliage silhouettes
    final treePaint = Paint()
      ..color = const Color(0xFF062558).withValues(alpha: .72);
    for (final cx in [0.07, 0.14, 0.22, 0.78, 0.86, 0.93]) {
      canvas.drawCircle(Offset(size.width * cx, horizon - 4), 22, treePaint);
    }

    // Foreground deep-navy fade so text and CTA pop cleanly
    final fade = Paint()
      ..shader = const LinearGradient(
        begin: Alignment.topCenter,
        end: Alignment.bottomCenter,
        colors: [
          Colors.transparent,
          Color(0xB804194A),
          Color(0xFA04163F),
        ],
        stops: [0.22, 0.56, 0.88],
      ).createShader(Offset.zero & size);
    canvas.drawRect(Offset.zero & size, fade);
  }

  @override
  bool shouldRepaint(covariant _CampusPainter oldDelegate) => false;
}
