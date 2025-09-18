"use client"

import type React from "react"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Camera, X, Check } from "lucide-react"

interface CameraCaptureProps {
  onCapture: (imageUrl: string) => void
  trigger: React.ReactNode
}

export function CameraCapture({ onCapture, trigger }: CameraCaptureProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [capturedImage, setCapturedImage] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const startCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
      })
      setStream(mediaStream)
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream
      }
    } catch (error) {
      console.error("Error accessing camera:", error)
    }
  }

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop())
      setStream(null)
    }
  }

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current
      const video = videoRef.current
      const context = canvas.getContext("2d")

      canvas.width = video.videoWidth
      canvas.height = video.videoHeight

      if (context) {
        context.drawImage(video, 0, 0)
        const imageUrl = canvas.toDataURL("image/jpeg", 0.8)
        setCapturedImage(imageUrl)
      }
    }
  }

  const savePhoto = () => {
    if (capturedImage) {
      onCapture(capturedImage)
      handleClose()
    }
  }

  const handleClose = () => {
    stopCamera()
    setCapturedImage(null)
    setIsOpen(false)
  }

  const handleOpen = () => {
    setIsOpen(true)
    setTimeout(startCamera, 100)
  }

  return (
    <>
      <div onClick={handleOpen}>{trigger}</div>
      <Dialog open={isOpen} onOpenChange={handleClose}>
        <DialogContent className="bg-card border-border text-foreground max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Camera className="w-5 h-5 mr-2" />
              Rasm olish
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {!capturedImage ? (
              <div className="relative">
                <video ref={videoRef} autoPlay playsInline className="w-full h-64 bg-black rounded-lg object-cover" />
                <canvas ref={canvasRef} className="hidden" />

                <div className="flex justify-center mt-4">
                  <Button
                    onClick={capturePhoto}
                    className="bg-red-600 hover:bg-red-700 rounded-full w-16 h-16 p-0 transform hover:scale-110 transition-all duration-200"
                  >
                    <Camera className="w-6 h-6" />
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <img
                  src={capturedImage || "/placeholder.svg"}
                  alt="Captured"
                  className="w-full h-64 object-cover rounded-lg"
                />

                <div className="flex justify-center space-x-4">
                  <Button
                    onClick={() => setCapturedImage(null)}
                    variant="outline"
                    className="flex items-center space-x-2"
                  >
                    <X className="w-4 h-4" />
                    <span>Qayta olish</span>
                  </Button>

                  <Button onClick={savePhoto} className="bg-green-600 hover:bg-green-700 flex items-center space-x-2">
                    <Check className="w-4 h-4" />
                    <span>Saqlash</span>
                  </Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
