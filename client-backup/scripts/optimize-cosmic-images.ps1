
Add-Type -AssemblyName System.Drawing

$source = "C:\Users\HomePC\Desktop\E-World\client\public\images\cosmic"
$backgroundOutput = Join-Path $source "optimized"
$thumbnailOutput = Join-Path $source "thumbnails"

New-Item -ItemType Directory -Force -Path $backgroundOutput | Out-Null
New-Item -ItemType Directory -Force -Path $thumbnailOutput | Out-Null

$jpegEncoder = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
    Where-Object { $_.MimeType -eq "image/jpeg" }

function Save-OptimizedImage {
    param(
        [string]$InputPath,
        [string]$OutputPath,
        [int]$MaxDimension,
        [long]$Quality
    )

    $original = [System.Drawing.Image]::FromFile($InputPath)

    try {
        $scale = [Math]::Min(
            1.0,
            $MaxDimension / [double][Math]::Max($original.Width, $original.Height)
        )

        $width = [Math]::Max(1, [int][Math]::Round($original.Width * $scale))
        $height = [Math]::Max(1, [int][Math]::Round($original.Height * $scale))

        $bitmap = New-Object System.Drawing.Bitmap($width, $height)

        try {
            $graphics = [System.Drawing.Graphics]::FromImage($bitmap)

            try {
                $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
                $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
                $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
                $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

                $graphics.DrawImage($original, 0, 0, $width, $height)
            }
            finally {
                $graphics.Dispose()
            }

            $encoderParameters = New-Object System.Drawing.Imaging.EncoderParameters(1)
            $encoderParameters.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
                [System.Drawing.Imaging.Encoder]::Quality,
                $Quality
            )

            try {
                $bitmap.Save($OutputPath, $jpegEncoder, $encoderParameters)
            }
            finally {
                $encoderParameters.Dispose()
            }
        }
        finally {
            $bitmap.Dispose()
        }
    }
    finally {
        $original.Dispose()
    }
}

$files = Get-ChildItem $source -File -Filter "*.jpg"

foreach ($file in $files) {
    $backgroundPath = Join-Path $backgroundOutput $file.Name
    $thumbnailPath = Join-Path $thumbnailOutput $file.Name

    Save-OptimizedImage `
        -InputPath $file.FullName `
        -OutputPath $backgroundPath `
        -MaxDimension 1920 `
        -Quality 82

    Save-OptimizedImage `
        -InputPath $file.FullName `
        -OutputPath $thumbnailPath `
        -MaxDimension 480 `
        -Quality 75

    Write-Host "Optimized: $($file.Name)" -ForegroundColor Green
}

Write-Host "`nOptimization complete." -ForegroundColor Cyan

Get-ChildItem $backgroundOutput, $thumbnailOutput -File |
    Select-Object DirectoryName, Name,
        @{Name="SizeMB"; Expression={[Math]::Round($_.Length / 1MB, 2)}} |
    Format-Table -AutoSize
