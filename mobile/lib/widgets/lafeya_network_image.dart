import 'package:flutter/material.dart';
import '../config/app_theme.dart';
import '../utils/formatters.dart';

class LafeyaNetworkImage extends StatefulWidget {
  final String imageUrl;
  final double? width;
  final double? height;
  final BoxFit fit;
  final BorderRadius? borderRadius;
  final IconData fallbackIcon;
  final String fallbackUrl;

  const LafeyaNetworkImage({
    super.key,
    required this.imageUrl,
    this.width,
    this.height,
    this.fit = BoxFit.cover,
    this.borderRadius,
    this.fallbackIcon = Icons.spa_outlined,
    this.fallbackUrl = LafeyaFormatters.defaultSalonImage,
  });

  @override
  State<LafeyaNetworkImage> createState() => _LafeyaNetworkImageState();
}

class _LafeyaNetworkImageState extends State<LafeyaNetworkImage> {
  bool _useFallbackUrl = false;

  @override
  void didUpdateWidget(covariant LafeyaNetworkImage oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.imageUrl != widget.imageUrl) {
      _useFallbackUrl = false;
    }
  }

  @override
  Widget build(BuildContext context) {
    final primary = widget.imageUrl.trim();
    final activeUrl = _useFallbackUrl || primary.isEmpty
        ? widget.fallbackUrl
        : primary;

    Widget child;
    if (activeUrl.isEmpty) {
      child = _iconFallback();
    } else {
      child = Image.network(
        activeUrl,
        width: widget.width,
        height: widget.height,
        fit: widget.fit,
        errorBuilder: (_, __, ___) {
          if (!_useFallbackUrl &&
              widget.fallbackUrl.isNotEmpty &&
              activeUrl != widget.fallbackUrl) {
            WidgetsBinding.instance.addPostFrameCallback((_) {
              if (mounted) setState(() => _useFallbackUrl = true);
            });
            return _loadingBox();
          }
          return _iconFallback();
        },
        loadingBuilder: (context, imageChild, progress) {
          if (progress == null) return imageChild;
          return _loadingBox();
        },
      );
    }

    if (widget.borderRadius != null) {
      return ClipRRect(
        borderRadius: widget.borderRadius!,
        child: child,
      );
    }
    return child;
  }

  Widget _loadingBox() {
    return Container(
      width: widget.width,
      height: widget.height,
      color: LafeyaColors.mutedCream,
      alignment: Alignment.center,
      child: const SizedBox(
        width: 18,
        height: 18,
        child: CircularProgressIndicator(
          strokeWidth: 2,
          color: LafeyaColors.dustyRose,
        ),
      ),
    );
  }

  Widget _iconFallback() {
    return Container(
      width: widget.width,
      height: widget.height,
      color: LafeyaColors.secondaryRose,
      alignment: Alignment.center,
      child: Icon(
        widget.fallbackIcon,
        color: LafeyaColors.dustyRose.withOpacity(0.75),
        size: 28,
      ),
    );
  }
}
