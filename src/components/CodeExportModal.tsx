import React, { useState } from 'react';
import { X, Code, Check, Download, FileText, Smartphone } from 'lucide-react';
import { APP_INFO } from '../data/brandData';

interface CodeExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CodeExportModal: React.FC<CodeExportModalProps> = ({ isOpen, onClose }) => {
  const [activeFormat, setActiveFormat] = useState<'flutter_pdf_word' | 'flutter_word_pdf' | 'flutter_pdf' | 'flutter_firebase' | 'flutter' | 'compose' | 'android_xml' | 'json'>('flutter_pdf_word');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const flutterPdfToWordDart = `// lib/features/converters/pdf_to_word_converter_service.dart
import 'dart:io';
import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:file_picker/file_picker.dart';
import 'package:syncfusion_flutter_pdf/pdf.dart' as sfPdf;
import 'package:archive/archive.dart';
import 'package:path_provider/path_provider.dart';

/// PDF Parser Service: Extract text & lines safely
class PdfParserService {
  static Future<Map<String, dynamic>> parsePdf(File pdfFile) async {
    final bytes = await pdfFile.readAsBytes();
    final sfPdf.PdfDocument document = sfPdf.PdfDocument(inputBytes: bytes);
    final sfPdf.PdfTextExtractor extractor = sfPdf.PdfTextExtractor(document);
    
    final text = extractor.extractText();
    final pageCount = document.pages.count;
    document.dispose();

    final isScanned = text.trim().split(RegExp(r'\s+')).where((w) => w.isNotEmpty).length < 5;

    return {
      'fullText': text,
      'pageCount': pageCount,
      'isScanned': isScanned,
    };
  }
}

/// DOCX Generator Service: Create valid OpenXML Word container
class DocxGeneratorService {
  static Future<File> generateDocx({
    required String extractedText,
    required String outputDocxName,
    Function(String status, double progress)? onProgress,
  }) async {
    if (onProgress != null) onProgress("Creating Word document...", 0.6);

    // Sanitize XML control characters
    final sanitizedText = extractedText.replaceAll(RegExp(r'[\x00-\x08\x0B\x0C\x0E-\x1F]'), '');

    // Construct valid OpenXML DOCX Zip container structure
    final archive = Archive();
    
    // [Content_Types].xml
    const contentTypes = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
        '</Types>';
    archive.addFile(ArchiveFile('[Content_Types].xml', contentTypes.length, contentTypes.codeUnits));

    // _rels/.rels
    const rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
        '</Relationships>';
    archive.addFile(ArchiveFile('_rels/.rels', rels.length, rels.codeUnits));

    // word/document.xml
    final paragraphsXml = sanitizedText.split('\n').map((line) => 
      '<w:p><w:r><w:t xml:space="preserve">\${line.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')}</w:t></w:r></w:p>'
    ).join('');

    final documentXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        '<w:body>$paragraphsXml</w:body>'
        '</w:document>';
    archive.addFile(ArchiveFile('word/document.xml', documentXml.length, documentXml.codeUnits));

    // Encode Zip Archive
    final encoder = ZipEncoder();
    final List<int>? zipBytes = encoder.encode(archive);

    if (zipBytes == null || zipBytes.length < 500) {
      throw Exception("Unable to create a valid Word document. Please try again.");
    }

    // Save to UNITRO Files / Word Folder
    final appDir = await getApplicationDocumentsDirectory();
    final wordDir = Directory('\${appDir.path}/UNITRO Files/Word Folder');
    if (!await wordDir.exists()) {
      await wordDir.create(recursive: true);
    }

    final sanitizedName = outputDocxName.endsWith('.docx') ? outputDocxName : '\$outputDocxName.docx';
    final outputFile = File('\${wordDir.path}/\$sanitizedName');
    await outputFile.writeAsBytes(zipBytes);

    // Validate PK Zip Magic Bytes (0x50, 0x4B, 0x03, 0x04)
    final checkBytes = await outputFile.readAsBytes();
    if (checkBytes.length < 4 || checkBytes[0] != 0x50 || checkBytes[1] != 0x4B) {
      throw Exception("Unable to create a valid Word document. Please try again.");
    }

    if (onProgress != null) onProgress("DOCX generation complete!", 1.0);
    return outputFile;
  }
}`;

  const flutterWordPdfDart = `// lib/features/converters/word_to_pdf_converter_service.dart
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:file_picker/file_picker.dart';
import 'package:docx_to_text/docx_to_text.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:path_provider/path_provider.dart';

class WordToPdfConverterService {
  // Pick Word File (.doc / .docx)
  Future<File?> pickWordFile() async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['doc', 'docx'],
    );

    if (result != null && result.files.single.path != null) {
      return File(result.files.single.path!);
    }
    return null;
  }

  // Convert Word file to PDF document & save in UNITRO Files / PDFs folder
  Future<File> convertWordToPdf({
    required File wordFile,
    required String outputPdfName,
  }) async {
    final bytes = await wordFile.readAsBytes();
    
    // Extract document text from .docx structure
    String extractedText = '';
    try {
      extractedText = docxToText(bytes);
    } catch (e) {
      extractedText = String.fromCharCodes(bytes).replaceAll(RegExp(r'[^\x20-\x7E\n\r\t]'), ' ');
    }

    final pdf = pw.Document();

    pdf.addPage(
      pw.MultiPage(
        pageFormat: PdfPageFormat.a4,
        margin: const pw.EdgeInsets.all(32),
        header: (pw.Context context) {
          return pw.Column(
            cross: pw.CrossAxisAlignment.start,
            children: [
              pw.Text('UNITRO Document Conversion Engine',
                  style: pw.TextStyle(fontSize: 9, color: PdfColors.purple700)),
              pw.Divider(color: PdfColors.grey300),
            ],
          );
        },
        footer: (pw.Context context) {
          return pw.Container(
            alignment: pw.Alignment.centerRight,
            margin: const pw.EdgeInsets.top(16),
            child: pw.Text(
              'Page \${context.pageNumber} of \${context.pagesCount}',
              style: const pw.TextStyle(fontSize: 8, color: PdfColors.grey500),
            ),
          );
        },
        build: (pw.Context context) {
          return [
            pw.Header(
              level: 0,
              child: pw.Text(
                outputPdfName.replaceAll('.pdf', ''),
                style: pw.TextStyle(fontSize: 20, fontWeight: pw.FontWeight.bold, color: PdfColors.purple900),
              ),
            ),
            pw.SizedBox(height: 12),
            pw.Paragraph(
              text: extractedText,
              style: const pw.TextStyle(fontSize: 10, lineHeight: 1.5, color: PdfColors.grey800),
            ),
          ];
        },
      ),
    );

    // Save output PDF file to UNITRO Files / PDFs directory
    final appDir = await getApplicationDocumentsDirectory();
    final pdfDir = Directory('\${appDir.path}/UNITRO Files/PDFs');
    if (!await pdfDir.exists()) {
      await pdfDir.create(recursive: true);
    }

    final sanitizedName = outputPdfName.endsWith('.pdf') ? outputPdfName : '\$outputPdfName.pdf';
    final outputFile = File('\${pdfDir.path}/\$sanitizedName');
    await outputFile.writeAsBytes(await pdf.save());

    return outputFile;
  }
}`;

  const flutterImagePdfDart = `// lib/features/converters/image_to_pdf_converter.dart
import 'dart:io';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:path_provider/path_provider.dart';

enum PdfPageSizeOption { a4, letter, original }
enum PdfOrientationOption { portrait, landscape }
enum PdfMarginOption { none, small, normal }

class ImageToPdfConverterService {
  final ImagePicker _picker = ImagePicker();

  // Pick multiple images from gallery (JPG, JPEG, PNG, WEBP)
  Future<List<File>> pickImagesFromGallery() async {
    final List<XFile> pickedFiles = await _picker.pickMultiImage(
      imageQuality: 92,
    );
    return pickedFiles.map((x) => File(x.path)).toList();
  }

  // Capture photo from camera (Camera permission requested on-demand)
  Future<File?> captureImageFromCamera() async {
    final XFile? photo = await _picker.pickImage(
      source: ImageSource.camera,
      imageQuality: 92,
    );
    if (photo == null) return null;
    return File(photo.path);
  }

  // Generate PDF File & save into UNITRO Files / PDFs folder
  Future<File> generatePdf({
    required List<File> imageFiles,
    required String pdfName,
    PdfPageSizeOption pageSize = PdfPageSizeOption.a4,
    PdfOrientationOption orientation = PdfOrientationOption.portrait,
    PdfMarginOption margin = PdfMarginOption.small,
  }) async {
    final pdf = pw.Document();

    // Determine Page Format
    PdfPageFormat pageFormat = PdfPageFormat.a4;
    if (pageSize == PdfPageSizeOption.letter) {
      pageFormat = PdfPageFormat.letter;
    }

    if (orientation == PdfOrientationOption.landscape) {
      pageFormat = pageFormat.landscape;
    }

    // Margins
    double marginValue = 10.0;
    if (margin == PdfMarginOption.none) marginValue = 0.0;
    if (margin == PdfMarginOption.normal) marginValue = 20.0;

    for (final imageFile in imageFiles) {
      final imageBytes = await imageFile.readAsBytes();
      final pdfImage = pw.MemoryImage(imageBytes);

      pdf.addPage(
        pw.Page(
          pageFormat: pageFormat,
          margin: pw.EdgeInsets.all(marginValue),
          build: (pw.Context context) {
            return pw.Center(
              child: pw.Image(pdfImage, fit: pw.BoxFit.contain),
            );
          },
        ),
      );
    }

    // Save output PDF to UNITRO Files / PDF Folder
    final appDir = await getApplicationDocumentsDirectory();
    final pdfDir = Directory('\${appDir.path}/UNITRO Files/PDFs');
    if (!await pdfDir.exists()) {
      await pdfDir.create(recursive: true);
    }

    final sanitizedName = pdfName.endsWith('.pdf') ? pdfName : '\$pdfName.pdf';
    final outputFile = File('\${pdfDir.path}/\$sanitizedName');
    await outputFile.writeAsBytes(await pdf.save());

    return outputFile;
  }
}`;

  const flutterFirebaseAuthDart = `// lib/services/firebase_auth_service.dart
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:cloud_firestore/cloud_firestore.dart';

class FirebaseAuthService {
  final FirebaseAuth _auth = FirebaseAuth.instance;
  final GoogleSignIn _googleSignIn = GoogleSignIn();
  final FirebaseFirestore _firestore = FirebaseFirestore.instance;

  // Stream auth changes for real-time session persistence
  Stream<User?> get authStateChanges => _auth.authStateChanges();

  // Current User getter
  User? get currentUser => _auth.currentUser;

  // Sign in with Google (Opens Official Google Account Picker)
  Future<UserCredential?> signInWithGoogle() async {
    try {
      // Trigger Google Account Picker
      final GoogleSignInAccount? googleUser = await _googleSignIn.signIn();
      if (googleUser == null) {
        // User cancelled account picker
        return null;
      }

      // Obtain Auth details from request
      final GoogleSignInAuthentication googleAuth = await googleUser.authentication;

      // Create Firebase Credential
      final OAuthCredential credential = GoogleAuthProvider.credential(
        accessToken: googleAuth.accessToken,
        idToken: googleAuth.idToken,
      );

      // Sign in to Firebase with Google Credential
      final UserCredential userCredential = await _auth.signInWithCredential(credential);
      final User? user = userCredential.user;

      if (user != null) {
        // Sync user profile to Firestore document: users/{uid}
        await _firestore.collection('users').doc(user.uid).set({
          'uid': user.uid,
          'displayName': user.displayName,
          'email': user.email,
          'photoURL': user.photoURL,
          'lastLogin': FieldValue.serverTimestamp(),
        }, SetOptions(merge: true));
      }

      return userCredential;
    } catch (e) {
      print('Google Auth Service Error: $e');
      rethrow;
    }
  }

  // Sign Out
  Future<void> signOut() async {
    await _googleSignIn.signOut();
    await _auth.signOut();
  }
}`;

  const flutterThemeDart = `// lib/theme/unitro_theme.dart
import 'package:flutter/material.dart';

class UnitroTheme {
  static const Color primaryRoyalBlue = Color(0xFF1E3A8A);
  static const Color secondaryDeepPurple = Color(0xFF4C1D95);
  static const Color accentPremiumGold = Color(0xFFF59E0B);
  
  static ThemeData get darkTheme {
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      scaffoldBackgroundColor: const Color(0xFF000000),
      colorScheme: const ColorScheme.dark(
        primary: primaryRoyalBlue,
        secondary: secondaryDeepPurple,
        tertiary: accentPremiumGold,
        surface: Color(0xFF0F172A),
        onPrimary: Colors.white,
        onSurface: Color(0xFFF8FAFC),
      ),
      fontFamily: 'PlusJakartaSans',
      appBarTheme: const AppBarTheme(
        backgroundColor: Color(0xFF000000),
        elevation: 0,
      ),
      cardTheme: CardTheme(
        color: const Color(0xFF0F172A),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16.0),
        ),
      ),
    );
  }

  static ThemeData get lightTheme {
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.light,
      scaffoldBackgroundColor: const Color(0xFFFFFFFF),
      colorScheme: const ColorScheme.light(
        primary: primaryRoyalBlue,
        secondary: secondaryDeepPurple,
        tertiary: accentPremiumGold,
        surface: Color(0xFFF8FAFC),
        onPrimary: Colors.white,
        onSurface: Color(0xFF0F172A),
      ),
      fontFamily: 'PlusJakartaSans',
    );
  }
}`;

  const jetpackComposeKt = `// ui/theme/Theme.kt
package com.unitro.app.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val RoyalBlue = Color(0xFF1E3A8A)
val DeepPurple = Color(0xFF4C1D95)
val PremiumGold = Color(0xFFF59E0B)

private val DarkColorScheme = darkColorScheme(
    primary = RoyalBlue,
    secondary = DeepPurple,
    tertiary = PremiumGold,
    background = Color(0xFF000000),
    surface = Color(0xFF0F172A)
)

@Composable
function UnitroTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = DarkColorScheme,
        content = content
    )
}`;

  const jsonTokens = `{
  "name": "UNITRO Design System Tokens",
  "version": "1.0.0",
  "colors": {
    "primary": "#1E3A8A",
    "secondary": "#4C1D95",
    "accent": "#F59E0B",
    "backgroundLight": "#FFFFFF",
    "backgroundDark": "#000000",
    "surfaceDark": "#0F172A"
  },
  "typography": {
    "fontFamilyHeading": "Plus Jakarta Sans",
    "fontFamilyBody": "Inter",
    "fontFamilyMono": "JetBrains Mono"
  },
  "borderRadius": {
    "micro": 8,
    "card": 16,
    "modal": 28,
    "pill": 100
  }
}`;

  const getActiveCode = () => {
    switch (activeFormat) {
      case 'flutter_pdf_word':
        return flutterPdfToWordDart;
      case 'flutter_word_pdf':
        return flutterWordPdfDart;
      case 'flutter_pdf':
        return flutterImagePdfDart;
      case 'flutter_firebase':
        return flutterFirebaseAuthDart;
      case 'flutter':
        return flutterThemeDart;
      case 'compose':
        return jetpackComposeKt;
      case 'json':
        return jsonTokens;
      case 'android_xml':
      default:
        return `<resources>
    <color name="unitro_primary_blue">#1E3A8A</color>
    <color name="unitro_deep_purple">#4C1D95</color>
    <color name="unitro_gold">#F59E0B</color>
    <color name="unitro_bg_dark">#000000</color>
</resources>`;
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(getActiveCode());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Download className="w-5 h-5 text-amber-400" />
            <h2 className="text-xl font-bold text-white">UNITRO Handoff Exporter</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Format Selector Bar */}
        <div className="px-6 py-3 bg-slate-950 border-b border-slate-800 flex space-x-2 overflow-x-auto text-xs font-semibold">
          <button
            onClick={() => setActiveFormat('flutter_pdf_word')}
            className={`px-3.5 py-1.5 rounded-xl transition-all ${
              activeFormat === 'flutter_pdf_word' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Flutter PDF→Word (.dart)
          </button>

          <button
            onClick={() => setActiveFormat('flutter_word_pdf')}
            className={`px-3.5 py-1.5 rounded-xl transition-all ${
              activeFormat === 'flutter_word_pdf' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Flutter Word→PDF (.dart)
          </button>

          <button
            onClick={() => setActiveFormat('flutter_pdf')}
            className={`px-3.5 py-1.5 rounded-xl transition-all ${
              activeFormat === 'flutter_pdf' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Flutter Image→PDF (.dart)
          </button>

          <button
            onClick={() => setActiveFormat('flutter_firebase')}
            className={`px-3.5 py-1.5 rounded-xl transition-all ${
              activeFormat === 'flutter_firebase' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Flutter Firebase Auth (.dart)
          </button>

          <button
            onClick={() => setActiveFormat('flutter')}
            className={`px-3.5 py-1.5 rounded-xl transition-all ${
              activeFormat === 'flutter' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Flutter ThemeData (.dart)
          </button>

          <button
            onClick={() => setActiveFormat('compose')}
            className={`px-3.5 py-1.5 rounded-xl transition-all ${
              activeFormat === 'compose' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Jetpack Compose (.kt)
          </button>

          <button
            onClick={() => setActiveFormat('android_xml')}
            className={`px-3.5 py-1.5 rounded-xl transition-all ${
              activeFormat === 'android_xml' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Android XML Resources
          </button>

          <button
            onClick={() => setActiveFormat('json')}
            className={`px-3.5 py-1.5 rounded-xl transition-all ${
              activeFormat === 'json' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
            }`}
          >
            Design Tokens (.json)
          </button>
        </div>

        {/* Code Content Viewport */}
        <div className="p-6 overflow-y-auto flex-1 font-mono text-xs text-amber-200 bg-slate-950">
          <pre>
            <code>{getActiveCode()}</code>
          </pre>
        </div>

        {/* Action Footer */}
        <div className="p-4 border-t border-slate-800 flex justify-end space-x-3 bg-slate-900">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:bg-slate-800 transition-all"
          >
            Close
          </button>
          <button
            onClick={handleCopy}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-amber-500 text-slate-950 font-bold text-xs shadow-lg transition-all flex items-center space-x-1.5"
          >
            {copied ? <Check className="w-4 h-4 text-slate-950" /> : <Code className="w-4 h-4" />}
            <span>{copied ? 'Copied Code!' : 'Copy Code to Clipboard'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
