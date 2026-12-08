import 'package:flutter/material.dart';
import '../config/app_theme.dart';
import '../state/app_state.dart';
import '../utils/error_formatter.dart';

class RegisterScreen extends StatefulWidget {
  final AppState appState;

  const RegisterScreen({super.key, required this.appState});

  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmController = TextEditingController();
  final _otpController = TextEditingController();

  bool _obscurePassword = true;
  bool _loading = false;
  bool _showOtp = false;
  String? _error;

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    _confirmController.dispose();
    _otpController.dispose();
    super.dispose();
  }

  Future<void> _handleRegister() async {
    final name = _nameController.text.trim();
    final email = _emailController.text.trim();
    final password = _passwordController.text;
    final confirm = _confirmController.text;

    setState(() => _error = null);

    if (email.isEmpty || password.isEmpty || confirm.isEmpty) {
      setState(() => _error = 'Email, password, dan konfirmasi wajib diisi.');
      return;
    }
    if (!RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$').hasMatch(email)) {
      setState(() => _error = 'Format email tidak valid.');
      return;
    }
    if (password.length < 6) {
      setState(() => _error = 'Password minimal 6 karakter.');
      return;
    }
    if (password != confirm) {
      setState(() => _error = 'Konfirmasi password tidak cocok.');
      return;
    }

    setState(() => _loading = true);
    try {
      final response = await widget.appState.authService.signUp(
        email: email,
        password: password,
        fullName: name,
      );

      if (!mounted) return;
      if (response.session != null) {
        Navigator.of(context).popUntil((route) => route.isFirst);
      } else {
        setState(() => _showOtp = true);
      }
    } catch (err) {
      if (!mounted) return;
      setState(() {
        _error = ErrorFormatter.format(
          err,
          'Pendaftaran gagal. Email mungkin sudah terdaftar.',
        );
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _handleVerifyOtp() async {
    final email = _emailController.text.trim();
    final token = _otpController.text.trim();

    if (token.length < 6) {
      setState(() => _error = 'Masukkan kode OTP 6 digit dari email Anda.');
      return;
    }

    setState(() {
      _error = null;
      _loading = true;
    });

    try {
      await widget.appState.authService.verifySignupOtp(
        email: email,
        token: token,
      );
      if (!mounted) return;
      Navigator.of(context).popUntil((route) => route.isFirst);
    } catch (err) {
      if (!mounted) return;
      setState(() {
        _error = ErrorFormatter.format(err, 'Kode verifikasi tidak valid.');
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _handleResendOtp() async {
    try {
      await widget.appState.authService.resendSignupOtp(_emailController.text);
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Kode verifikasi baru telah dikirim ke email Anda.'),
        ),
      );
    } catch (err) {
      if (!mounted) return;
      setState(() {
        _error = ErrorFormatter.format(err, 'Gagal mengirim ulang kode.');
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_showOtp) {
      return Scaffold(
        appBar: AppBar(title: const Text('Verifikasi Email')),
        body: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(20),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 420),
                child: Card(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const Icon(
                          Icons.mark_email_read_outlined,
                          size: 48,
                          color: LafeyaColors.dustyRose,
                        ),
                        const SizedBox(height: 12),
                        Text(
                          'Masukkan Kode Verifikasi',
                          textAlign: TextAlign.center,
                          style: LafeyaTheme.displayFont(fontSize: 22),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'Kode 6 digit telah dikirim ke ${_emailController.text.trim()}',
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                            fontSize: 13,
                            color: LafeyaColors.mutedBrown,
                          ),
                        ),
                        const SizedBox(height: 18),
                        if (_error != null) ...[
                          Container(
                            padding: const EdgeInsets.all(12),
                            decoration: BoxDecoration(
                              color:
                                  LafeyaColors.destructiveRed.withOpacity(0.1),
                              borderRadius: BorderRadius.circular(14),
                            ),
                            child: Text(
                              _error!,
                              textAlign: TextAlign.center,
                              style: const TextStyle(
                                fontSize: 13,
                                color: LafeyaColors.destructiveRed,
                              ),
                            ),
                          ),
                          const SizedBox(height: 14),
                        ],
                        TextField(
                          controller: _otpController,
                          keyboardType: TextInputType.number,
                          maxLength: 6,
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                            fontSize: 22,
                            letterSpacing: 8,
                            fontWeight: FontWeight.w700,
                          ),
                          decoration: const InputDecoration(
                            hintText: '000000',
                            counterText: '',
                          ),
                        ),
                        const SizedBox(height: 18),
                        ElevatedButton(
                          onPressed: _loading ? null : _handleVerifyOtp,
                          child: _loading
                              ? const SizedBox(
                                  width: 20,
                                  height: 20,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    color: Colors.white,
                                  ),
                                )
                              : const Text('Verifikasi & Masuk'),
                        ),
                        const SizedBox(height: 12),
                        TextButton(
                          onPressed: _loading ? null : _handleResendOtp,
                          child: const Text('Kirim Ulang Kode'),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(title: const Text('Buat Akun Baru')),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Card(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text(
                        'Bergabung dengan LAFEYA',
                        style: LafeyaTheme.displayFont(fontSize: 22),
                      ),
                      const SizedBox(height: 4),
                      const Text(
                        'Daftar untuk mulai reservasi layanan salon premium',
                        style: TextStyle(
                          fontSize: 13,
                          color: LafeyaColors.mutedBrown,
                        ),
                      ),
                      const SizedBox(height: 18),
                      if (_error != null) ...[
                        Container(
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: LafeyaColors.destructiveRed.withOpacity(0.1),
                            borderRadius: BorderRadius.circular(14),
                          ),
                          child: Text(
                            _error!,
                            textAlign: TextAlign.center,
                            style: const TextStyle(
                              fontSize: 13,
                              color: LafeyaColors.destructiveRed,
                            ),
                          ),
                        ),
                        const SizedBox(height: 14),
                      ],
                      const Text(
                        'Nama Lengkap',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const SizedBox(height: 6),
                      TextField(
                        controller: _nameController,
                        textCapitalization: TextCapitalization.words,
                        decoration: const InputDecoration(
                          hintText: 'Nama Anda (opsional)',
                          prefixIcon: Icon(Icons.person_outline, size: 18),
                        ),
                      ),
                      const SizedBox(height: 14),
                      const Text(
                        'Email',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const SizedBox(height: 6),
                      TextField(
                        controller: _emailController,
                        keyboardType: TextInputType.emailAddress,
                        decoration: const InputDecoration(
                          hintText: 'nama@email.com',
                          prefixIcon: Icon(Icons.mail_outline, size: 18),
                        ),
                      ),
                      const SizedBox(height: 14),
                      const Text(
                        'Password',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const SizedBox(height: 6),
                      TextField(
                        controller: _passwordController,
                        obscureText: _obscurePassword,
                        decoration: InputDecoration(
                          hintText: 'Minimal 6 karakter',
                          prefixIcon: const Icon(Icons.lock_outline, size: 18),
                          suffixIcon: IconButton(
                            onPressed: () => setState(
                              () => _obscurePassword = !_obscurePassword,
                            ),
                            icon: Icon(
                              _obscurePassword
                                  ? Icons.visibility_outlined
                                  : Icons.visibility_off_outlined,
                              size: 18,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 14),
                      const Text(
                        'Konfirmasi Password',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      const SizedBox(height: 6),
                      TextField(
                        controller: _confirmController,
                        obscureText: _obscurePassword,
                        onSubmitted: (_) => _handleRegister(),
                        decoration: const InputDecoration(
                          hintText: 'Ulangi password',
                          prefixIcon: Icon(Icons.lock_outline, size: 18),
                        ),
                      ),
                      const SizedBox(height: 20),
                      ElevatedButton(
                        onPressed: _loading ? null : _handleRegister,
                        child: _loading
                            ? const SizedBox(
                                width: 20,
                                height: 20,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  color: Colors.white,
                                ),
                              )
                            : const Text('Daftar Sekarang'),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
