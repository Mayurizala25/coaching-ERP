import 'package:flutter/material.dart';

const skilloraNavy = Color(0xFF061B4A);
const skilloraBlue = Color(0xFF0755C9);
const skilloraGold = Color(0xFFFFC43D);
const skilloraLogoAsset = 'assets/branding/skillora_brand_logo.png';

class SkilloraMark extends StatelessWidget {
  const SkilloraMark({super.key, this.size = 48, this.light = false});

  final double size;
  final bool light;

  @override
  Widget build(BuildContext context) => SizedBox.square(
    dimension: size,
    child: Image.asset(
      skilloraLogoAsset,
      width: size,
      height: size,
      fit: BoxFit.contain,
      filterQuality: FilterQuality.high,
      semanticLabel: 'Skillora official logo',
    ),
  );
}

class SkilloraWordmark extends StatelessWidget {
  const SkilloraWordmark({super.key, this.size = 24, this.light = false});

  final double size;
  final bool light;

  @override
  Widget build(BuildContext context) => RichText(
    text: TextSpan(
      style: TextStyle(
        fontSize: size,
        fontWeight: FontWeight.w900,
        letterSpacing: -.6,
        height: 1,
      ),
      children: [
        TextSpan(
          text: 'Skill',
          style: TextStyle(color: light ? Colors.white : skilloraNavy),
        ),
        const TextSpan(
          text: 'ora',
          style: TextStyle(color: skilloraGold),
        ),
      ],
    ),
  );
}

class SkilloraBrandLockup extends StatelessWidget {
  const SkilloraBrandLockup({
    super.key,
    this.markSize = 44,
    this.wordmarkSize = 21,
    this.light = false,
    this.subtitle = 'Academic ERP',
    this.centered = false,
    this.showDivider = false,
  });

  final double markSize;
  final double wordmarkSize;
  final bool light;
  final String subtitle;
  final bool centered;
  final bool showDivider;

  @override
  Widget build(BuildContext context) {
    final lockup = Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        SkilloraMark(size: markSize, light: light),
        if (showDivider) ...[
          const SizedBox(width: 10),
          Container(
            width: 1.4,
            height: markSize * 0.62,
            color: light
                ? Colors.white.withValues(alpha: 0.42)
                : skilloraNavy.withValues(alpha: 0.22),
          ),
          const SizedBox(width: 10),
        ] else
          SizedBox(width: markSize * .22),
        Flexible(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: [
              SkilloraWordmark(size: wordmarkSize, light: light),
              if (subtitle.isNotEmpty) ...[
                const SizedBox(height: 3),
                Text(
                  subtitle,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: light
                        ? Colors.white.withValues(alpha: .84)
                        : const Color(0xFF53627F),
                    fontSize: wordmarkSize * .5,
                    fontWeight: FontWeight.w600,
                    letterSpacing: .1,
                  ),
                ),
              ],
            ],
          ),
        ),
      ],
    );
    return centered ? Center(child: lockup) : lockup;
  }
}

class SkilloraTopWaveStrip extends StatelessWidget {
  const SkilloraTopWaveStrip({super.key});

  @override
  Widget build(BuildContext context) => SizedBox(
    height: 18,
    width: double.infinity,
    child: CustomPaint(painter: _SkilloraTopWavePainter()),
  );
}

class _SkilloraTopWavePainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final navy = Path()
      ..lineTo(size.width, 0)
      ..lineTo(size.width, 6)
      ..quadraticBezierTo(size.width * .68, 16, size.width * .32, 6)
      ..quadraticBezierTo(size.width * .12, 1, 0, 10)
      ..close();
    canvas.drawPath(navy, Paint()..color = skilloraNavy);

    final gold = Path()
      ..moveTo(0, 10)
      ..quadraticBezierTo(size.width * .12, 1, size.width * .32, 6)
      ..quadraticBezierTo(size.width * .68, 16, size.width, 6);
    canvas.drawPath(
      gold,
      Paint()
        ..color = skilloraGold
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.6,
    );
  }

  @override
  bool shouldRepaint(covariant _SkilloraTopWavePainter oldDelegate) => false;
}

class SkilloraPageHeader extends StatelessWidget {
  const SkilloraPageHeader({
    super.key,
    required this.title,
    this.subtitle,
    this.titleKey,
    this.trailing,
  });

  final String title;
  final String? subtitle;
  final Key? titleKey;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Row(
        children: [
          Container(
            width: 3.5,
            height: 20,
            decoration: BoxDecoration(
              color: const Color(0xFF0A4DA6),
              borderRadius: BorderRadius.circular(2),
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              title,
              key: titleKey,
              style: Theme.of(context).textTheme.titleLarge?.copyWith(
                fontSize: 20,
                fontWeight: FontWeight.w800,
                color: skilloraNavy,
              ),
            ),
          ),
          ?trailing,
        ],
      ),
      if (subtitle != null) ...[
        const SizedBox(height: 3),
        Text(subtitle!, style: Theme.of(context).textTheme.bodySmall),
      ],
    ],
  );
}
